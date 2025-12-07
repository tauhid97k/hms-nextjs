import { getPaginationQuery } from "@/lib/pagination";
import prisma from "@/lib/prisma";
import { paginationSchema } from "@/schema/paginationSchema";
import { createPrescriptionSchema } from "@/schema/prescriptionSchema";
import { ORPCError } from "@orpc/server";
import { object, string } from "yup";
import { Prisma, PrismaClient } from "../prisma/generated/client";
import { os, protectedOS } from "./context";

type TransactionClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

/**
 * Generate unique prescription ID with database-level locking
 * Format: PRS{YY}-{NNNNNN} (e.g., PRS25-000001)
 */
async function generatePrescriptionId(tx: TransactionClient): Promise<string> {
  const currentYear = new Date().getFullYear();
  const yearSuffix = currentYear.toString().slice(-2);
  const prefix = `PRS${yearSuffix}-`;

  const lastPrescription = await tx.$queryRaw<
    Array<{ prescriptionId: string }>
  >`
    SELECT "prescriptionId"
    FROM prescriptions
    WHERE "prescriptionId" LIKE ${prefix + "%"}
    ORDER BY "prescriptionId" DESC
    FOR UPDATE
    LIMIT 1
  `;

  let nextSequential = 1;

  if (lastPrescription.length > 0 && lastPrescription[0].prescriptionId) {
    const lastSequential = parseInt(
      lastPrescription[0].prescriptionId.split("-")[1],
    );
    nextSequential = lastSequential + 1;
  }

  return `${prefix}${nextSequential.toString().padStart(6, "0")}`;
}

// Create prescription
export const createPrescription = protectedOS
  .route({
    method: "POST",
    path: "/prescriptions",
    summary: "Create a new prescription",
  })
  .input(createPrescriptionSchema)
  .handler(async ({ input, context }) => {
    // Check if appointment exists
    const appointment = await prisma.appointments.findUnique({
      where: { id: input.appointmentId },
    });

    if (!appointment) {
      throw new ORPCError("NOT_FOUND", { message: "Appointment not found" });
    }

    // Check if prescription already exists for this appointment
    const existingPrescription = await prisma.prescriptions.findFirst({
      where: { appointmentId: input.appointmentId },
    });

    if (existingPrescription) {
      throw new ORPCError("CONFLICT", {
        message: "Prescription already exists for this appointment",
      });
    }

    // Check if appointment is in consultation status
    if (appointment.status !== "IN_CONSULTATION") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Can only prescribe for appointments in consultation",
      });
    }

    // Create prescription with items in a transaction
    const prescription = await prisma.$transaction(async (tx) => {
      // Generate unique prescription ID
      const prescriptionId = await generatePrescriptionId(tx);

      // Create prescription
      const newPrescription = await tx.prescriptions.create({
        data: {
          prescriptionId,
          appointmentId: input.appointmentId,
          doctorId: input.doctorId,
          notes: input.notes,
          followUpDate: input.followUpDate,
          needsHospitalization: input.needsHospitalization || false,
          hospitalizationNotes: input.hospitalizationNotes,
          initiatedBy: context.user.id,
        },
      });

      // Create prescription items (medicines)
      if (input.items && input.items.length > 0) {
        await tx.prescription_items.createMany({
          data: input.items.map((item) => ({
            prescriptionId: newPrescription.id,
            medicineId: item.medicineId,
            instructionId: item.instructionId,
            duration: item.duration,
            notes: item.notes,
            isOptional: item.isOptional || false,
          })),
        });
      }

      // Create prescription tests
      if (input.tests && input.tests.length > 0) {
        await tx.prescription_tests.createMany({
          data: input.tests.map((test) => ({
            prescriptionId: newPrescription.id,
            testTypeId: test.testTypeId,
            notes: test.notes,
            isOptional: test.isOptional || false,
          })),
        });
      }

      // Return prescription with items and tests
      return tx.prescriptions.findUnique({
        where: { id: newPrescription.id },
        include: {
          items: {
            include: {
              medicine: true,
              instruction: true,
            },
          },
          tests: {
            include: {
              testType: true,
            },
          },
          doctor: {
            include: {
              user: true,
              department: true,
            },
          },
        },
      });
    });

    return prescription;
  });

// Get prescription by appointment ID
export const getPrescriptionByAppointment = os
  .route({
    method: "GET",
    path: "/prescriptions/appointment/:appointmentId",
    summary: "Get prescription by appointment ID",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const prescription = await prisma.prescriptions.findFirst({
      where: { appointmentId: input },
      include: {
        items: {
          include: {
            medicine: true,
            instruction: true,
          },
        },
        tests: {
          include: {
            testType: true,
          },
        },
        doctor: {
          include: {
            user: true,
            department: true,
          },
        },
      },
    });

    return prescription;
  });

// Get all prescriptions for a patient (with pagination)
export const getPrescriptionsByPatient = os
  .route({
    method: "GET",
    path: "/prescriptions/patient/:patientId",
    summary: "Get all prescriptions for a patient",
  })
  .input(
    paginationSchema.concat(
      object({
        patientId: string().required(),
        startDate: string().optional(),
        endDate: string().optional(),
      }),
    ),
  )
  .handler(async ({ input }) => {
    const { skip, take, page, limit } = getPaginationQuery(input);

    // Build where clause
    const where: Prisma.prescriptionsWhereInput = {
      appointment: {
        patientId: input.patientId,
      },
    };

    // Date range filter
    if (input.startDate || input.endDate) {
      where.createdAt = {};
      if (input.startDate) {
        where.createdAt.gte = new Date(input.startDate);
      }
      if (input.endDate) {
        where.createdAt.lte = new Date(input.endDate);
      }
    }

    const [prescriptions, total] = await prisma.$transaction([
      prisma.prescriptions.findMany({
        where,
        skip,
        take,
        include: {
          items: {
            include: {
              medicine: true,
              instruction: true,
            },
          },
          tests: {
            include: {
              testType: true,
            },
          },
          doctor: {
            include: {
              user: true,
              department: true,
            },
          },
          appointment: {
            select: {
              id: true,
              appointmentDate: true,
              appointmentType: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.prescriptions.count({ where }),
    ]);

    return {
      data: prescriptions,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

// Get all prescriptions with pagination, search, and filters
export const getAllPrescriptions = protectedOS
  .route({
    method: "GET",
    path: "/prescriptions",
    summary: "Get all prescriptions with pagination",
  })
  .input(
    paginationSchema.concat(
      object({
        search: string().optional().default(""),
        doctorId: string().optional().default(""),
      }),
    ),
  )
  .handler(async ({ input }) => {
    const { skip, take, page, limit } = getPaginationQuery(input);

    // Build where clause
    const where: Prisma.prescriptionsWhereInput = {};

    // Search filter (prescription ID, patient name, or doctor name)
    if (input.search) {
      where.OR = [
        {
          prescriptionId: { contains: input.search, mode: "insensitive" },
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
              patientId: { contains: input.search, mode: "insensitive" },
            },
          },
        },
        {
          doctor: {
            user: {
              name: { contains: input.search, mode: "insensitive" },
            },
          },
        },
      ];
    }

    // Doctor filter
    if (input.doctorId) {
      where.doctorId = input.doctorId;
    }

    const [prescriptions, total] = await prisma.$transaction([
      prisma.prescriptions.findMany({
        where,
        skip,
        take,
        include: {
          items: {
            include: {
              medicine: true,
              instruction: true,
            },
          },
          tests: {
            include: {
              testType: true,
            },
          },
          doctor: {
            include: {
              user: true,
              department: true,
            },
          },
          appointment: {
            include: {
              patient: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.prescriptions.count({ where }),
    ]);

    return {
      data: prescriptions,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

// Get single prescription by ID
export const getPrescriptionById = protectedOS
  .route({
    method: "GET",
    path: "/prescriptions/:id",
    summary: "Get prescription by ID",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const prescription = await prisma.prescriptions.findUnique({
      where: { id: input },
      include: {
        items: {
          include: {
            medicine: true,
            instruction: true,
          },
        },
        tests: {
          include: {
            testType: true,
          },
        },
        doctor: {
          include: {
            user: true,
            department: true,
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

    return prescription;
  });

// Update prescription
export const updatePrescription = protectedOS
  .route({
    method: "PATCH",
    path: "/prescriptions/:id",
    summary: "Update prescription",
  })
  .input(
    object({
      id: string().required(),
    }).concat(createPrescriptionSchema),
  )
  .handler(async ({ input, context }) => {
    const {
      id,
      items,
      tests,
      needsHospitalization,
      hospitalizationNotes,
      ...prescriptionData
    } = input;

    // Update prescription with items and tests in a transaction
    const prescription = await prisma.$transaction(async (tx) => {
      // Update prescription
      await tx.prescriptions.update({
        where: { id },
        data: {
          ...prescriptionData,
          needsHospitalization: needsHospitalization || false,
          hospitalizationNotes,
          initiatedBy: context.user.id,
        },
      });

      // Delete existing items (medicines can always be replaced)
      await tx.prescription_items.deleteMany({
        where: { prescriptionId: id },
      });

      // For tests, only delete those that haven't been ordered yet
      // Tests with status ORDERED have linked test_orders and should be preserved
      await tx.prescription_tests.deleteMany({
        where: {
          prescriptionId: id,
          status: "PENDING", // Only delete pending tests
        },
      });

      // Create new items
      if (items && items.length > 0) {
        await tx.prescription_items.createMany({
          data: items.map((item) => ({
            prescriptionId: id,
            medicineId: item.medicineId,
            instructionId: item.instructionId,
            duration: item.duration,
            notes: item.notes,
            isOptional: item.isOptional || false,
          })),
        });
      }

      // For tests, get existing ordered test type IDs to avoid duplicates
      const existingOrderedTests = await tx.prescription_tests.findMany({
        where: {
          prescriptionId: id,
          status: { not: "PENDING" }, // ORDERED, DECLINED, etc.
        },
        select: { testTypeId: true },
      });
      const orderedTestTypeIds = new Set(
        existingOrderedTests.map((t) => t.testTypeId),
      );

      // Create only new tests that aren't already ordered
      if (tests && tests.length > 0) {
        const newTests = tests.filter(
          (test) => !orderedTestTypeIds.has(test.testTypeId),
        );

        if (newTests.length > 0) {
          await tx.prescription_tests.createMany({
            data: newTests.map((test) => ({
              prescriptionId: id,
              testTypeId: test.testTypeId,
              notes: test.notes,
              isOptional: test.isOptional || false,
            })),
          });
        }
      }

      // Return updated prescription with relations
      return await tx.prescriptions.findUnique({
        where: { id },
        include: {
          items: {
            include: {
              medicine: true,
              instruction: true,
            },
          },
          tests: {
            include: {
              testType: true,
            },
          },
          doctor: {
            include: {
              user: true,
              department: true,
            },
          },
          appointment: {
            include: {
              patient: true,
            },
          },
        },
      });
    });

    return prescription;
  });

// Search prescriptions for async select (debounced search)
export const searchPrescriptionsForSelect = os
  .route({
    method: "GET",
    path: "/prescriptions/search-for-select",
    summary: "Search prescriptions for async select dropdown",
  })
  .input(
    object({
      search: string().default(""),
      limit: string().default("100"),
    }),
  )
  .handler(async ({ input }) => {
    const limit = Math.min(parseInt(input.limit), 100);

    // Only search if there's a search term
    if (!input.search.trim()) {
      return [];
    }

    const where: Prisma.prescriptionsWhereInput = {
      OR: [
        { prescriptionId: { contains: input.search, mode: "insensitive" } },
        {
          appointment: {
            patient: { name: { contains: input.search, mode: "insensitive" } },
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
          doctor: {
            user: { name: { contains: input.search, mode: "insensitive" } },
          },
        },
      ],
    };

    const prescriptions = await prisma.prescriptions.findMany({
      where,
      include: {
        doctor: {
          include: {
            user: { select: { name: true } },
            department: { select: { name: true } },
          },
        },
        appointment: {
          include: {
            patient: {
              select: { id: true, patientId: true, name: true, phone: true },
            },
          },
        },
        tests: {
          where: { status: { in: ["PENDING", "DECLINED"] } },
          select: { id: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    // Transform for select options
    return prescriptions.map((p) => ({
      id: p.id,
      prescriptionId: p.prescriptionId,
      patientId: p.appointment.patient.patientId,
      patientName: p.appointment.patient.name,
      patientPhone: p.appointment.patient.phone,
      date: p.createdAt,
      pendingTestsCount: p.tests.length,
    }));
  });

// Get prescription by ID (UUID) for test order creation
export const getPrescriptionForTestOrder = os
  .route({
    method: "GET",
    path: "/prescriptions/for-test-order/:id",
    summary: "Get prescription by ID for test order creation",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const prescription = await prisma.prescriptions.findFirst({
      where: { id: input },
      include: {
        items: {
          include: {
            medicine: true,
            instruction: true,
          },
        },
        tests: {
          where: {
            status: { in: ["PENDING", "DECLINED"] },
          },
          include: {
            testType: true,
            testOrder: true, // Include linked test order if exists
          },
        },
        doctor: {
          include: {
            user: true,
            department: true,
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

    return prescription;
  });

// Delete prescription
export const deletePrescription = protectedOS
  .route({
    method: "DELETE",
    path: "/prescriptions/:id",
    summary: "Delete prescription",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    // Delete prescription (cascade will delete items and tests)
    await prisma.prescriptions.delete({
      where: { id: input },
    });

    return { success: true };
  });
