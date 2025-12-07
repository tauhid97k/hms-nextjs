import prisma from "@/lib/prisma";
import { ORPCError } from "@orpc/server";
import { mixed, object, string } from "yup";
import { Prisma } from "../prisma/generated/client";
import { protectedOS } from "./context";

/**
 * Get test result by test order ID
 */
export const getTestResultByOrder = protectedOS
  .route({
    method: "GET",
    path: "/test-results/by-order/:testOrderId",
    summary: "Get test result by test order ID",
  })
  .input(string().required())
  .handler(async ({ input: testOrderId }) => {
    const result = await prisma.test_results.findUnique({
      where: { testOrderId },
      include: {
        template: {
          select: {
            id: true,
            name: true,
            content: true,
            testType: { select: { id: true, name: true, code: true } },
          },
        },
        testOrder: {
          include: {
            testType: { select: { id: true, name: true, code: true } },
            appointment: {
              include: {
                patient: { select: { id: true, patientId: true, name: true } },
                doctor: { include: { user: { select: { name: true } } } },
              },
            },
            prescription: { select: { id: true, prescriptionId: true } },
          },
        },
        initiatedByUser: { select: { id: true, name: true } },
        reviewedByUser: { select: { id: true, name: true } },
      },
    });

    return result;
  });

/**
 * Get test result by ID
 */
export const getTestResult = protectedOS
  .route({
    method: "GET",
    path: "/test-results/:id",
    summary: "Get test result by ID",
  })
  .input(string().required())
  .handler(async ({ input: id }) => {
    const result = await prisma.test_results.findUnique({
      where: { id },
      include: {
        template: {
          select: {
            id: true,
            name: true,
            content: true,
            testType: { select: { id: true, name: true, code: true } },
          },
        },
        testOrder: {
          include: {
            testType: { select: { id: true, name: true, code: true } },
            appointment: {
              include: {
                patient: { select: { id: true, patientId: true, name: true } },
                doctor: { include: { user: { select: { name: true } } } },
              },
            },
            prescription: { select: { id: true, prescriptionId: true } },
          },
        },
        initiatedByUser: { select: { id: true, name: true } },
        reviewedByUser: { select: { id: true, name: true } },
      },
    });

    if (!result) {
      throw new ORPCError("NOT_FOUND", { message: "Test result not found" });
    }

    return result;
  });

/**
 * Get all test results pending review (IN_REVIEW status)
 */
export const getTestResultsForReview = protectedOS
  .route({
    method: "GET",
    path: "/test-results/for-review",
    summary: "Get test results pending review",
  })
  .input(
    object({
      page: string().default("1"),
      limit: string().default("10"),
      search: string().optional(),
      labId: string().optional(),
    }),
  )
  .handler(async ({ input }) => {
    const page = parseInt(input.page);
    const limit = Math.min(parseInt(input.limit), 100);
    const skip = (page - 1) * limit;

    const where: Prisma.test_resultsWhereInput = {
      status: "IN_REVIEW",
    };

    // Filter by lab if provided
    if (input.labId) {
      where.testOrder = {
        testType: { labId: input.labId },
      };
    }

    // Search by patient name, patient ID, or test name
    if (input.search) {
      where.OR = [
        {
          testOrder: {
            appointment: {
              patient: {
                name: { contains: input.search, mode: "insensitive" },
              },
            },
          },
        },
        {
          testOrder: {
            appointment: {
              patient: {
                patientId: { contains: input.search, mode: "insensitive" },
              },
            },
          },
        },
        {
          testOrder: {
            testType: {
              name: { contains: input.search, mode: "insensitive" },
            },
          },
        },
      ];
    }

    const [results, total] = await prisma.$transaction([
      prisma.test_results.findMany({
        where,
        include: {
          template: {
            select: { id: true, name: true },
          },
          testOrder: {
            include: {
              testType: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                  lab: { select: { id: true, name: true } },
                },
              },
              appointment: {
                include: {
                  patient: {
                    select: { id: true, patientId: true, name: true },
                  },
                },
              },
              prescription: { select: { id: true, prescriptionId: true } },
            },
          },
          initiatedByUser: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "asc" }, // Oldest first for review queue
        skip,
        take: limit,
      }),
      prisma.test_results.count({ where }),
    ]);

    return {
      data: results,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

/**
 * Create test result (submit for review)
 * This creates the result and sets test order status to IN_REVIEW
 */
export const createTestResult = protectedOS
  .route({
    method: "POST",
    path: "/test-results",
    summary: "Create test result and submit for review",
  })
  .input(
    object({
      testOrderId: string().required("Test order ID is required"),
      templateId: string().required("Template ID is required"),
      resultData: mixed().required("Result data is required"),
    }),
  )
  .handler(async ({ input, context }) => {
    // Verify test order exists and is in correct status
    const testOrder = await prisma.test_orders.findUnique({
      where: { id: input.testOrderId },
      include: { result: true },
    });

    if (!testOrder) {
      throw new ORPCError("NOT_FOUND", { message: "Test order not found" });
    }

    if (testOrder.result) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Test result already exists for this order",
      });
    }

    if (testOrder.status !== "IN_PROGRESS") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Test order must be IN_PROGRESS to submit results",
      });
    }

    // Verify template exists
    const template = await prisma.test_templates.findUnique({
      where: { id: input.templateId },
    });

    if (!template) {
      throw new ORPCError("NOT_FOUND", { message: "Template not found" });
    }

    // Create result and update test order status in transaction
    const now = new Date().toISOString();
    const currentMeta = (testOrder.meta as Record<string, unknown>) || {};

    const [result] = await prisma.$transaction([
      prisma.test_results.create({
        data: {
          testOrderId: input.testOrderId,
          templateId: input.templateId,
          initiatedBy: context.user.id,
          resultData: input.resultData as Prisma.InputJsonValue,
          status: "IN_REVIEW",
        },
        include: {
          template: { select: { id: true, name: true } },
          testOrder: {
            include: {
              testType: { select: { id: true, name: true, code: true } },
            },
          },
          initiatedByUser: { select: { id: true, name: true } },
        },
      }),
      prisma.test_orders.update({
        where: { id: input.testOrderId },
        data: {
          status: "IN_REVIEW",
          meta: {
            ...currentMeta,
            submittedAt: now,
            submittedBy: context.user.id,
          } as Prisma.InputJsonValue,
        },
      }),
    ]);

    return result;
  });

/**
 * Update test result (edit before review)
 */
export const updateTestResult = protectedOS
  .route({
    method: "PUT",
    path: "/test-results/:id",
    summary: "Update test result",
  })
  .input(
    object({
      id: string().required(),
      resultData: mixed().required("Result data is required"),
    }),
  )
  .handler(async ({ input }) => {
    const existing = await prisma.test_results.findUnique({
      where: { id: input.id },
    });

    if (!existing) {
      throw new ORPCError("NOT_FOUND", { message: "Test result not found" });
    }

    // Can only edit if not yet completed
    if (
      existing.status === "COMPLETED" ||
      existing.status === "RELEASED" ||
      existing.status === "DELIVERED"
    ) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Cannot edit completed/released results",
      });
    }

    const result = await prisma.test_results.update({
      where: { id: input.id },
      data: {
        resultData: input.resultData as Prisma.InputJsonValue,
      },
      include: {
        template: { select: { id: true, name: true } },
        testOrder: {
          include: {
            testType: { select: { id: true, name: true, code: true } },
          },
        },
      },
    });

    return result;
  });

/**
 * Approve test result (pathologist action)
 * Sets status to COMPLETED
 */
export const approveTestResult = protectedOS
  .route({
    method: "POST",
    path: "/test-results/:id/approve",
    summary: "Approve test result",
  })
  .input(
    object({
      id: string().required(),
      reviewNotes: string().optional(),
    }),
  )
  .handler(async ({ input, context }) => {
    const existing = await prisma.test_results.findUnique({
      where: { id: input.id },
      include: { testOrder: true },
    });

    if (!existing) {
      throw new ORPCError("NOT_FOUND", { message: "Test result not found" });
    }

    if (existing.status !== "IN_REVIEW") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Can only approve results that are IN_REVIEW",
      });
    }

    const now = new Date().toISOString();
    const currentMeta =
      (existing.testOrder.meta as Record<string, unknown>) || {};

    // Update result and test order in transaction
    const [result] = await prisma.$transaction([
      prisma.test_results.update({
        where: { id: input.id },
        data: {
          status: "COMPLETED",
          reviewedBy: context.user.id,
          reviewNotes: input.reviewNotes,
          completedAt: new Date(),
        },
        include: {
          template: { select: { id: true, name: true } },
          testOrder: {
            include: {
              testType: { select: { id: true, name: true, code: true } },
            },
          },
          reviewedByUser: { select: { id: true, name: true } },
        },
      }),
      prisma.test_orders.update({
        where: { id: existing.testOrderId },
        data: {
          status: "COMPLETED",
          meta: {
            ...currentMeta,
            reviewedAt: now,
            reviewedBy: context.user.id,
            completedAt: now,
          } as Prisma.InputJsonValue,
        },
      }),
    ]);

    return result;
  });

/**
 * Reject test result (send for revision)
 * Sets status to NEEDS_REVISION
 */
export const rejectTestResult = protectedOS
  .route({
    method: "POST",
    path: "/test-results/:id/reject",
    summary: "Reject test result and send for revision",
  })
  .input(
    object({
      id: string().required(),
      reviewNotes: string().required("Review notes are required for rejection"),
    }),
  )
  .handler(async ({ input, context }) => {
    const existing = await prisma.test_results.findUnique({
      where: { id: input.id },
      include: { testOrder: true },
    });

    if (!existing) {
      throw new ORPCError("NOT_FOUND", { message: "Test result not found" });
    }

    if (existing.status !== "IN_REVIEW") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Can only reject results that are IN_REVIEW",
      });
    }

    const now = new Date().toISOString();
    const currentMeta =
      (existing.testOrder.meta as Record<string, unknown>) || {};
    const revisionCount = ((currentMeta.revisionCount as number) || 0) + 1;

    // Update result and test order in transaction
    const [result] = await prisma.$transaction([
      prisma.test_results.update({
        where: { id: input.id },
        data: {
          status: "NEEDS_REVISION",
          reviewedBy: context.user.id,
          reviewNotes: input.reviewNotes,
        },
        include: {
          template: { select: { id: true, name: true } },
          testOrder: {
            include: {
              testType: { select: { id: true, name: true, code: true } },
            },
          },
          reviewedByUser: { select: { id: true, name: true } },
        },
      }),
      prisma.test_orders.update({
        where: { id: existing.testOrderId },
        data: {
          status: "NEEDS_REVISION",
          meta: {
            ...currentMeta,
            reviewedAt: now,
            reviewedBy: context.user.id,
            revisionCount,
            revisionNotes: input.reviewNotes,
          } as Prisma.InputJsonValue,
        },
      }),
    ]);

    return result;
  });

/**
 * Resubmit test result after revision
 * Sets status back to IN_REVIEW
 */
export const resubmitTestResult = protectedOS
  .route({
    method: "POST",
    path: "/test-results/:id/resubmit",
    summary: "Resubmit test result after revision",
  })
  .input(
    object({
      id: string().required(),
      resultData: mixed().required("Result data is required"),
    }),
  )
  .handler(async ({ input, context }) => {
    const existing = await prisma.test_results.findUnique({
      where: { id: input.id },
      include: { testOrder: true },
    });

    if (!existing) {
      throw new ORPCError("NOT_FOUND", { message: "Test result not found" });
    }

    if (existing.status !== "NEEDS_REVISION") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Can only resubmit results that NEED_REVISION",
      });
    }

    const now = new Date().toISOString();
    const currentMeta =
      (existing.testOrder.meta as Record<string, unknown>) || {};

    // Update result and test order in transaction
    const [result] = await prisma.$transaction([
      prisma.test_results.update({
        where: { id: input.id },
        data: {
          status: "IN_REVIEW",
          resultData: input.resultData as Prisma.InputJsonValue,
          reviewedBy: null, // Clear previous reviewer
          reviewNotes: null, // Clear previous notes
        },
        include: {
          template: { select: { id: true, name: true } },
          testOrder: {
            include: {
              testType: { select: { id: true, name: true, code: true } },
            },
          },
        },
      }),
      prisma.test_orders.update({
        where: { id: existing.testOrderId },
        data: {
          status: "IN_REVIEW",
          meta: {
            ...currentMeta,
            resubmittedAt: now,
            resubmittedBy: context.user.id,
          } as Prisma.InputJsonValue,
        },
      }),
    ]);

    return result;
  });

/**
 * Release test result (make ready for patient pickup)
 */
export const releaseTestResult = protectedOS
  .route({
    method: "POST",
    path: "/test-results/:id/release",
    summary: "Release test result for patient pickup",
  })
  .input(string().required())
  .handler(async ({ input: id, context }) => {
    const existing = await prisma.test_results.findUnique({
      where: { id },
      include: { testOrder: true },
    });

    if (!existing) {
      throw new ORPCError("NOT_FOUND", { message: "Test result not found" });
    }

    if (existing.status !== "COMPLETED") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Can only release COMPLETED results",
      });
    }

    const now = new Date().toISOString();
    const currentMeta =
      (existing.testOrder.meta as Record<string, unknown>) || {};

    const [result] = await prisma.$transaction([
      prisma.test_results.update({
        where: { id },
        data: {
          status: "RELEASED",
          releasedAt: new Date(),
        },
        include: {
          template: { select: { id: true, name: true } },
          testOrder: {
            include: {
              testType: { select: { id: true, name: true, code: true } },
            },
          },
        },
      }),
      prisma.test_orders.update({
        where: { id: existing.testOrderId },
        data: {
          status: "RELEASED",
          meta: {
            ...currentMeta,
            releasedAt: now,
            releasedBy: context.user.id,
          } as Prisma.InputJsonValue,
        },
      }),
    ]);

    return result;
  });

/**
 * Mark test result as delivered to patient
 */
export const deliverTestResult = protectedOS
  .route({
    method: "POST",
    path: "/test-results/:id/deliver",
    summary: "Mark test result as delivered to patient",
  })
  .input(
    object({
      id: string().required(),
      deliveredTo: string().optional(), // Name of person who collected
    }),
  )
  .handler(async ({ input, context }) => {
    const existing = await prisma.test_results.findUnique({
      where: { id: input.id },
      include: { testOrder: true },
    });

    if (!existing) {
      throw new ORPCError("NOT_FOUND", { message: "Test result not found" });
    }

    if (existing.status !== "RELEASED") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Can only deliver RELEASED results",
      });
    }

    const now = new Date().toISOString();
    const currentMeta =
      (existing.testOrder.meta as Record<string, unknown>) || {};

    const [result] = await prisma.$transaction([
      prisma.test_results.update({
        where: { id: input.id },
        data: {
          status: "DELIVERED",
          deliveredAt: new Date(),
          deliveredTo: input.deliveredTo,
        },
        include: {
          template: { select: { id: true, name: true } },
          testOrder: {
            include: {
              testType: { select: { id: true, name: true, code: true } },
            },
          },
        },
      }),
      prisma.test_orders.update({
        where: { id: existing.testOrderId },
        data: {
          status: "DELIVERED",
          meta: {
            ...currentMeta,
            deliveredAt: now,
            deliveredBy: context.user.id,
            deliveredTo: input.deliveredTo,
          } as Prisma.InputJsonValue,
        },
      }),
    ]);

    return result;
  });
