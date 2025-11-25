import prisma from "@/lib/prisma";
import { generateBillNumber } from "@/lib/queue-emitter";
import { array, object, string } from "yup";
import { Prisma } from "../prisma/generated/client";
import { protectedOS } from "./context";

/**
 * Create test orders from a prescription
 * This is used by receptionist/accountant to order tests recommended by doctor
 */
export const createTestOrdersFromPrescription = protectedOS
  .route({
    method: "POST",
    path: "/test-orders/from-prescription",
    summary: "Create test orders from prescription",
  })
  .input(
    object({
      prescriptionId: string().required("Prescription ID is required"),
      testIds: array(string().required())
        .min(1, "At least one test must be selected")
        .required("Test IDs are required"),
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
      throw new Error("Prescription not found");
    }

    // Validate all testIds belong to this prescription
    const prescriptionTestIds = prescription.tests.map((t) => t.id);
    const invalidTestIds = input.testIds.filter(
      (id) => !prescriptionTestIds.includes(id),
    );

    if (invalidTestIds.length > 0) {
      throw new Error("Some test IDs do not belong to this prescription");
    }

    // Check if any of the selected tests are already ordered
    const alreadyOrderedTests = prescription.tests.filter(
      (t) => input.testIds.includes(t.id) && t.status === "ORDERED",
    );

    if (alreadyOrderedTests.length > 0) {
      throw new Error(
        `Some tests are already ordered: ${alreadyOrderedTests
          .map((t) => t.testType.name)
          .join(", ")}`,
      );
    }

    // Calculate total for selected tests
    const selectedTests = prescription.tests.filter((t) =>
      input.testIds.includes(t.id),
    );
    const totalAmount = selectedTests.reduce(
      (sum, t) => sum + (t.testType.price || 0),
      0,
    );

    // Create test orders and bill in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Generate bill number
      const billNumber = await generateBillNumber();

      // Create bill for test orders
      const bill = await tx.bills.create({
        data: {
          billNumber,
          patientId: prescription.appointment.patient.id,
          appointmentId: prescription.appointmentId,
          billableType: "test_order",
          billableId: prescription.id, // Link to prescription
          totalAmount,
          dueAmount: totalAmount,
          paidAmount: 0,
          status: "PENDING",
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

      // Update non-selected prescription_tests status to DECLINED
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

      return {
        bill,
        billItems,
        testOrders,
        orderedCount: testOrders.length,
        declinedCount: nonSelectedTestIds.length,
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
