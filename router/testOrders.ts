import prisma from "@/lib/prisma";
import { generateBillNumber } from "@/lib/queue-emitter";
import { ORPCError } from "@orpc/server";
import { array, object, string } from "yup";
import { Prisma } from "../prisma/generated/client";
import { protectedOS } from "./context";

/**
 * Create test orders from a prescription
 * This is used by receptionist/accountant to order tests recommended by doctor
 * Now includes payment processing in the same transaction
 */
export const createTestOrdersFromPrescription = protectedOS
  .route({
    method: "POST",
    path: "/test-orders/from-prescription",
    summary: "Create test orders from prescription with optional payment",
  })
  .input(
    object({
      prescriptionId: string().required("Prescription ID is required"),
      testIds: array(string().required())
        .min(1, "At least one test must be selected")
        .required("Test IDs are required"),
      // Payment method - required only if marking as paid
      paymentMethod: string().optional(),
    }),
  )
  .handler(async ({ input, context }) => {
    // Get prescription with tests
    const prescription = await prisma.prescriptions.findUnique({
      where: { id: input.prescriptionId },
      include: {
        tests: {
          include: {
            testType: true,
          },
        },
        appointment: {
          include: {
            patient: true,
          },
        },
      },
    });

    if (!prescription) {
      throw new ORPCError("NOT_FOUND", { message: "Prescription not found" });
    }

    // Validate all testIds belong to this prescription
    const prescriptionTestIds = prescription.tests.map((t) => t.id);
    const invalidTestIds = input.testIds.filter(
      (id) => !prescriptionTestIds.includes(id),
    );

    if (invalidTestIds.length > 0) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Some test IDs do not belong to this prescription",
      });
    }

    // Check if any of the selected tests are already ordered
    const alreadyOrderedTests = prescription.tests.filter(
      (t) => input.testIds.includes(t.id) && t.status === "ORDERED",
    );

    if (alreadyOrderedTests.length > 0) {
      throw new ORPCError("BAD_REQUEST", {
        message: `Some tests are already ordered: ${alreadyOrderedTests
          .map((t) => t.testType.name)
          .join(", ")}`,
      });
    }

    // Calculate total for selected tests
    const selectedTests = prescription.tests.filter((t) =>
      input.testIds.includes(t.id),
    );
    const totalAmount = selectedTests.reduce(
      (sum, t) => sum + (t.testType.price || 0),
      0,
    );

    // Determine bill status based on payment method presence
    const hasPayment = !!input.paymentMethod;
    const billStatus = hasPayment ? "PAID" : "PENDING";
    const paidAmount = hasPayment ? totalAmount : 0;
    const dueAmount = hasPayment ? 0 : totalAmount;

    // Create test orders and bill in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Generate bill number
      const billNumber = await generateBillNumber();

      // Create bill for test orders
      const bill = await tx.bills.create({
        data: {
          billNumber,
          billableType: "TEST",
          billableId: prescription.id, // Link to prescription
          totalAmount,
          dueAmount,
          paidAmount,
          status: billStatus,
          billingDate: new Date(),
          initiatedBy: context.user.id,
        },
      });

      // Create bill items for each test
      const billItems = await Promise.all(
        selectedTests.map((test) =>
          tx.bill_items.create({
            data: {
              billId: bill.id,
              itemableType: "test",
              itemableId: test.testTypeId,
              itemName: test.testType.name,
              quantity: 1,
              unitPrice: test.testType.price || 0,
              total: test.testType.price || 0,
            },
          }),
        ),
      );

      // Create test orders for selected tests
      const testOrders = await Promise.all(
        selectedTests.map((test) =>
          tx.test_orders.create({
            data: {
              prescriptionTestId: test.id,
              prescriptionId: prescription.id,
              appointmentId: prescription.appointmentId,
              testTypeId: test.testTypeId,
              initiatedBy: context.user.id,
              status: "ORDERED",
              priority: "normal",
              billId: bill.id,
            },
          }),
        ),
      );

      // Update selected prescription_tests status to ORDERED
      await tx.prescription_tests.updateMany({
        where: {
          id: { in: input.testIds },
        },
        data: {
          status: "ORDERED",
        },
      });

      // Update non-selected prescription_tests status to DECLINED (for tracking)
      const nonSelectedTestIds = prescriptionTestIds.filter(
        (id) => !input.testIds.includes(id),
      );

      if (nonSelectedTestIds.length > 0) {
        // Only decline tests that are still PENDING
        await tx.prescription_tests.updateMany({
          where: {
            id: { in: nonSelectedTestIds },
            status: "PENDING",
          },
          data: {
            status: "DECLINED",
          },
        });
      }

      // Create payment record if payment method provided
      let payment = null;
      if (hasPayment) {
        payment = await tx.payments.create({
          data: {
            billId: bill.id,
            amount: totalAmount,
            paymentMethod: input.paymentMethod!,
            initiatedBy: context.user.id,
            status: "success",
            paymentDate: new Date(),
          },
        });
      }

      return {
        bill,
        billItems,
        testOrders,
        payment,
        orderedCount: testOrders.length,
      };
    });

    return result;
  });

/**
 * Get test orders for a prescription
 */
export const getTestOrdersByPrescription = protectedOS
  .route({
    method: "GET",
    path: "/test-orders/by-prescription/:prescriptionId",
    summary: "Get test orders by prescription ID",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const testOrders = await prisma.test_orders.findMany({
      where: { prescriptionId: input },
      include: {
        testType: true,
        prescriptionTest: true,
        result: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return testOrders;
  });

/**
 * Get all test orders with pagination
 */
export const getTestOrders = protectedOS
  .route({
    method: "GET",
    path: "/test-orders",
    summary: "Get all test orders",
  })
  .input(
    object({
      page: string().default("1"),
      limit: string().default("10"),
      status: string().optional(),
      appointmentId: string().optional(),
      search: string().optional(),
      labId: string().optional(),
    }),
  )
  .handler(async ({ input }) => {
    const page = parseInt(input.page);
    const limit = Math.min(parseInt(input.limit), 100);
    const skip = (page - 1) * limit;

    const where: Prisma.test_ordersWhereInput = {};

    if (input.status) {
      where.status = input.status as "ORDERED" | "IN_PROGRESS" | "COMPLETED";
    }

    if (input.appointmentId) {
      where.appointmentId = input.appointmentId;
    }

    if (input.labId) {
      where.testType = {
        labId: input.labId,
      };
    }

    // Search by patient name, patient ID, or test name
    if (input.search) {
      where.OR = [
        {
          appointment: {
            patient: {
              name: { contains: input.search, mode: "insensitive" },
            },
          },
        },
        {
          appointment: {
            patient: {
              patientId: { contains: input.search, mode: "insensitive" },
            },
          },
        },
        {
          testType: {
            name: { contains: input.search, mode: "insensitive" },
          },
        },
        {
          prescription: {
            prescriptionId: { contains: input.search, mode: "insensitive" },
          },
        },
      ];
    }

    const [testOrders, total] = await prisma.$transaction([
      prisma.test_orders.findMany({
        where,
        include: {
          testType: {
            include: {
              lab: true,
            },
          },
          appointment: {
            include: {
              patient: {
                select: {
                  id: true,
                  patientId: true,
                  name: true,
                },
              },
              doctor: {
                include: {
                  user: { select: { name: true } },
                },
              },
            },
          },
          prescription: {
            select: {
              id: true,
              prescriptionId: true,
            },
          },
          prescriptionTest: true,
          result: true,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.test_orders.count({ where }),
    ]);

    return {
      data: testOrders,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

/**
 * Get test orders grouped by bill (for table display)
 */
export const getTestOrdersGroupedByBill = protectedOS
  .route({
    method: "GET",
    path: "/test-orders/grouped",
    summary: "Get test orders grouped by bill",
  })
  .input(
    object({
      page: string().default("1"),
      limit: string().default("10"),
      status: string().optional(),
      search: string().optional(),
    }),
  )
  .handler(async ({ input }) => {
    const page = parseInt(input.page);
    const limit = Math.min(parseInt(input.limit), 100);
    const skip = (page - 1) * limit;

    // Build where clause for bills with TEST billableType
    const where: Prisma.billsWhereInput = {
      billableType: "TEST",
    };

    if (input.status) {
      where.status = input.status as "PENDING" | "PARTIAL" | "PAID";
    }

    if (input.search) {
      where.OR = [
        { billNumber: { contains: input.search, mode: "insensitive" } },
      ];
    }

    const [bills, total] = await prisma.$transaction([
      prisma.bills.findMany({
        where,
        include: {
          testOrders: {
            include: {
              testType: true,
              appointment: {
                include: {
                  patient: {
                    select: {
                      id: true,
                      patientId: true,
                      name: true,
                    },
                  },
                  doctor: {
                    include: {
                      user: { select: { name: true } },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.bills.count({ where }),
    ]);

    // Get prescription IDs for display
    const prescriptionIds = bills.map((b) => b.billableId).filter(Boolean);
    const prescriptions = await prisma.prescriptions.findMany({
      where: { id: { in: prescriptionIds } },
      select: { id: true, prescriptionId: true },
    });
    const prescriptionMap = new Map(
      prescriptions.map((p) => [p.id, p.prescriptionId]),
    );

    // Transform to grouped format - get patient/doctor from first test order
    const groupedOrders = bills.map((bill) => {
      const firstOrder = bill.testOrders[0];
      return {
        id: bill.id,
        billNumber: bill.billNumber,
        billableId: bill.billableId, // internal prescription ID for invoice
        prescriptionId: prescriptionMap.get(bill.billableId) || null, // display ID
        patient: firstOrder?.appointment?.patient || null,
        doctor: firstOrder?.appointment?.doctor || null,
        testCount: bill.testOrders.length,
        tests: bill.testOrders.map((to) => to.testType.name),
        totalAmount: bill.totalAmount,
        paidAmount: bill.paidAmount,
        dueAmount: bill.dueAmount,
        status: bill.status,
        createdAt: bill.createdAt,
      };
    });

    return {
      data: groupedOrders,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

/**
 * Get test orders by bill ID (for detail view)
 */
export const getTestOrdersByBill = protectedOS
  .route({
    method: "GET",
    path: "/test-orders/by-bill/:billId",
    summary: "Get test orders by bill ID",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const testOrders = await prisma.test_orders.findMany({
      where: { billId: input },
      include: {
        testType: {
          include: {
            lab: true,
          },
        },
        prescriptionTest: true,
        result: true,
      },
      orderBy: { createdAt: "asc" },
    });

    return testOrders;
  });

/**
 * Get single test order with bill details
 */
export const getTestOrderWithBill = protectedOS
  .route({
    method: "GET",
    path: "/test-orders/:id/with-bill",
    summary: "Get test order with bill details",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const testOrder = await prisma.test_orders.findUnique({
      where: { id: input },
      include: {
        testType: {
          include: {
            lab: true,
          },
        },
        appointment: {
          include: {
            patient: true,
            doctor: {
              include: {
                user: { select: { name: true } },
                department: { select: { name: true } },
              },
            },
          },
        },
        prescription: {
          select: {
            id: true,
            prescriptionId: true,
          },
        },
        prescriptionTest: true,
        result: true,
        bill: {
          include: {
            billItems: true,
            payments: true,
          },
        },
      },
    });

    if (!testOrder) {
      throw new ORPCError("NOT_FOUND", { message: "Test order not found" });
    }

    return testOrder;
  });

/**
 * Update test order status
 */
export const updateTestOrderStatus = protectedOS
  .route({
    method: "PATCH",
    path: "/test-orders/:id/status",
    summary: "Update test order status",
  })
  .input(
    object({
      id: string().required(),
      status: string()
        .oneOf([
          "ORDERED",
          "IN_PROGRESS",
          "IN_REVIEW",
          "NEEDS_REVISION",
          "COMPLETED",
          "RELEASED",
          "DELIVERED",
          "CANCELLED",
        ])
        .required(),
    }),
  )
  .handler(async ({ input, context }) => {
    // Get current test order to update meta
    const current = await prisma.test_orders.findUnique({
      where: { id: input.id },
    });

    if (!current) {
      throw new ORPCError("NOT_FOUND", { message: "Test order not found" });
    }

    // Build meta updates based on status transition
    const currentMeta = (current.meta as Record<string, unknown>) || {};
    const now = new Date().toISOString();
    const userId = context.user?.id;

    const metaUpdates: Record<string, unknown> = { ...currentMeta };

    switch (input.status) {
      case "IN_REVIEW":
        metaUpdates.submittedAt = now;
        break;
      case "NEEDS_REVISION":
        metaUpdates.reviewedAt = now;
        metaUpdates.reviewedBy = userId;
        metaUpdates.revisionCount =
          ((currentMeta.revisionCount as number) || 0) + 1;
        break;
      case "COMPLETED":
        metaUpdates.reviewedAt = now;
        metaUpdates.reviewedBy = userId;
        metaUpdates.completedAt = now;
        break;
      case "RELEASED":
        metaUpdates.releasedAt = now;
        break;
      case "DELIVERED":
        metaUpdates.deliveredAt = now;
        break;
    }

    const testOrder = await prisma.test_orders.update({
      where: { id: input.id },
      data: {
        status: input.status,
        meta: metaUpdates as Prisma.InputJsonValue,
      },
    });

    return testOrder;
  });

/**
 * Delete test order
 */
export const deleteTestOrder = protectedOS
  .route({
    method: "DELETE",
    path: "/test-orders/:id",
    summary: "Delete test order",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    // Get test order to find related data
    const testOrder = await prisma.test_orders.findUnique({
      where: { id: input },
      include: {
        bill: true,
      },
    });

    if (!testOrder) {
      throw new ORPCError("NOT_FOUND", { message: "Test order not found" });
    }

    // Check if bill has any payments
    if (testOrder.bill) {
      const payments = await prisma.payments.findMany({
        where: { billId: testOrder.bill.id },
      });

      if (payments.length > 0) {
        throw new ORPCError("BAD_REQUEST", {
          message: "Cannot delete test order with payments",
        });
      }
    }

    // Delete in transaction
    await prisma.$transaction(async (tx) => {
      // Revert prescription test status to PENDING
      if (testOrder.prescriptionTestId) {
        await tx.prescription_tests.update({
          where: { id: testOrder.prescriptionTestId },
          data: { status: "PENDING" },
        });
      }

      // Delete bill items for this test
      if (testOrder.billId) {
        await tx.bill_items.deleteMany({
          where: {
            billId: testOrder.billId,
            itemableType: "test",
            itemableId: testOrder.testTypeId,
          },
        });

        // Check if bill has other items
        const remainingItems = await tx.bill_items.count({
          where: { billId: testOrder.billId },
        });

        // If no items left, delete the bill
        if (remainingItems === 0) {
          await tx.bills.delete({
            where: { id: testOrder.billId },
          });
        } else {
          // Recalculate bill total
          const items = await tx.bill_items.findMany({
            where: { billId: testOrder.billId },
          });
          const newTotal = items.reduce((sum, item) => sum + item.total, 0);
          await tx.bills.update({
            where: { id: testOrder.billId },
            data: {
              totalAmount: newTotal,
              dueAmount: newTotal,
            },
          });
        }
      }

      // Delete test order
      await tx.test_orders.delete({
        where: { id: input },
      });
    });

    return { success: true };
  });

/**
 * Get test orders grouped by prescription (for new table design)
 * Each row represents a prescription with all its orders consolidated
 */
export const getTestOrdersGroupedByPrescription = protectedOS
  .route({
    method: "GET",
    path: "/test-orders/grouped-by-prescription",
    summary: "Get test orders grouped by prescription",
  })
  .input(
    object({
      page: string().default("1"),
      limit: string().default("10"),
      status: string().optional(), // Filter by payment status
      search: string().optional(),
    }),
  )
  .handler(async ({ input }) => {
    const page = parseInt(input.page);
    const limit = Math.min(parseInt(input.limit), 100);
    const skip = (page - 1) * limit;

    // First, get all prescriptions that have test orders
    const prescriptionsWithOrders = await prisma.prescriptions.findMany({
      where: {
        testOrders: { some: {} },
        ...(input.search
          ? {
              OR: [
                {
                  prescriptionId: {
                    contains: input.search,
                    mode: "insensitive",
                  },
                },
                {
                  appointment: {
                    patient: {
                      name: { contains: input.search, mode: "insensitive" },
                    },
                  },
                },
                {
                  appointment: {
                    patient: {
                      patientId: {
                        contains: input.search,
                        mode: "insensitive",
                      },
                    },
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        appointment: {
          include: {
            patient: {
              select: { id: true, patientId: true, name: true },
            },
            doctor: {
              include: { user: { select: { name: true } } },
            },
          },
        },
        testOrders: {
          include: {
            testType: true,
            bill: true,
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Filter by payment status if provided
    let filteredPrescriptions = prescriptionsWithOrders;
    if (input.status) {
      filteredPrescriptions = prescriptionsWithOrders.filter((p) => {
        const bills = p.testOrders
          .map((to) => to.bill)
          .filter((b): b is NonNullable<typeof b> => b !== null);
        const uniqueBills = [...new Map(bills.map((b) => [b.id, b])).values()];

        if (input.status === "PAID") {
          return uniqueBills.every((b) => b.status === "PAID");
        } else if (input.status === "PENDING") {
          return uniqueBills.some((b) => b.status !== "PAID");
        }
        return true;
      });
    }

    const total = filteredPrescriptions.length;
    const paginatedPrescriptions = filteredPrescriptions.slice(
      skip,
      skip + limit,
    );

    // Transform to grouped format
    const groupedOrders = paginatedPrescriptions.map((prescription) => {
      const bills = prescription.testOrders
        .map((to) => to.bill)
        .filter((b): b is NonNullable<typeof b> => b !== null);
      const uniqueBills = [...new Map(bills.map((b) => [b.id, b])).values()];

      const totalAmount = uniqueBills.reduce(
        (sum, b) => sum + b.totalAmount,
        0,
      );
      const paidAmount = uniqueBills.reduce((sum, b) => sum + b.paidAmount, 0);
      const dueAmount = uniqueBills.reduce((sum, b) => sum + b.dueAmount, 0);

      const paidCount = uniqueBills.filter((b) => b.status === "PAID").length;
      const unpaidCount = uniqueBills.length - paidCount;

      // Determine overall payment status
      let paymentStatus: "PAID" | "PARTIAL" | "PENDING" = "PAID";
      if (unpaidCount === uniqueBills.length) {
        paymentStatus = "PENDING";
      } else if (unpaidCount > 0) {
        paymentStatus = "PARTIAL";
      }

      // Get last order date
      const lastOrderDate = prescription.testOrders[0]?.createdAt || null;

      return {
        id: prescription.id,
        prescriptionId: prescription.prescriptionId,
        patient: prescription.appointment?.patient || null,
        doctor: prescription.appointment?.doctor || null,
        orderCount: uniqueBills.length,
        testCount: prescription.testOrders.length,
        lastOrderDate,
        totalAmount,
        paidAmount,
        dueAmount,
        paidCount,
        unpaidCount,
        paymentStatus,
      };
    });

    return {
      data: groupedOrders,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

/**
 * Get all orders (bills) for a specific prescription
 * Used in View Orders modal
 */
export const getOrdersForPrescription = protectedOS
  .route({
    method: "GET",
    path: "/test-orders/prescription/:prescriptionId/orders",
    summary: "Get all orders for a prescription",
  })
  .input(string().required())
  .handler(async ({ input: prescriptionId }) => {
    const prescription = await prisma.prescriptions.findUnique({
      where: { id: prescriptionId },
      include: {
        appointment: {
          include: {
            patient: {
              select: { id: true, patientId: true, name: true, phone: true },
            },
            doctor: {
              include: { user: { select: { name: true } } },
            },
          },
        },
        tests: {
          include: { testType: true },
        },
      },
    });

    if (!prescription) {
      throw new ORPCError("NOT_FOUND", { message: "Prescription not found" });
    }

    // Get all bills for this prescription
    const bills = await prisma.bills.findMany({
      where: {
        billableType: "TEST",
        billableId: prescriptionId,
      },
      include: {
        billItems: true,
        payments: {
          orderBy: { paymentDate: "desc" },
        },
        testOrders: {
          include: {
            testType: {
              include: { lab: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Calculate totals
    const totalAmount = bills.reduce((sum, b) => sum + b.totalAmount, 0);
    const paidAmount = bills.reduce((sum, b) => sum + b.paidAmount, 0);
    const dueAmount = bills.reduce((sum, b) => sum + b.dueAmount, 0);
    const paidCount = bills.filter((b) => b.status === "PAID").length;
    const unpaidCount = bills.length - paidCount;

    // Get unpaid bill IDs for bulk payment
    const unpaidBillIds = bills
      .filter((b) => b.status !== "PAID")
      .map((b) => b.id);

    return {
      prescription: {
        id: prescription.id,
        prescriptionId: prescription.prescriptionId,
        patient: prescription.appointment?.patient || null,
        doctor: prescription.appointment?.doctor || null,
        totalTests: prescription.tests.length,
        orderedTests: prescription.tests.filter((t) => t.status === "ORDERED")
          .length,
      },
      bills: bills.map((bill) => ({
        id: bill.id,
        billNumber: bill.billNumber,
        totalAmount: bill.totalAmount,
        paidAmount: bill.paidAmount,
        dueAmount: bill.dueAmount,
        status: bill.status,
        createdAt: bill.createdAt,
        tests: bill.testOrders.map((to) => ({
          id: to.id,
          name: to.testType.name,
          lab: to.testType.lab?.name || null,
          price: to.testType.price || 0,
          status: to.status,
        })),
        payments: bill.payments,
      })),
      summary: {
        totalAmount,
        paidAmount,
        dueAmount,
        orderCount: bills.length,
        paidCount,
        unpaidCount,
        unpaidBillIds,
      },
    };
  });
