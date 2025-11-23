import { getPaginationQuery } from "@/lib/pagination";
import prisma from "@/lib/prisma";
import { paginationSchema } from "@/schema/paginationSchema";
import { createPrescriptionSchema } from "@/schema/prescriptionSchema";
import { object, string } from "yup";
import { Prisma } from "../prisma/generated/client";
import { os, protectedOS } from "./context";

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
      throw new Error("Appointment not found");
    }

    // Check if prescription already exists for this appointment
    const existingPrescription = await prisma.prescriptions.findFirst({
      where: { appointmentId: input.appointmentId },
    });

    if (existingPrescription) {
      throw new Error("Prescription already exists for this appointment");
    }

    // Check if appointment is in consultation status
    if (appointment.status !== "IN_CONSULTATION") {
      throw new Error("Can only prescribe for appointments in consultation");
    }

    // Create prescription with items in a transaction
    const prescription = await prisma.$transaction(async (tx) => {
      // Create prescription
      const newPrescription = await tx.prescriptions.create({
        data: {
          appointmentId: input.appointmentId,
          doctorId: input.doctorId,
          notes: input.notes,
          followUpDate: input.followUpDate,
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

    // Search filter (patient name or doctor name)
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
      throw new Error("Prescription not found");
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
    const { id, items, tests, ...prescriptionData } = input;

    // Update prescription with items and tests in a transaction
    const prescription = await prisma.$transaction(async (tx) => {
      // Update prescription
      await tx.prescriptions.update({
        where: { id },
        data: {
          ...prescriptionData,
          initiatedBy: context.user.id,
        },
      });

      // Delete existing items and tests
      await tx.prescription_items.deleteMany({
        where: { prescriptionId: id },
      });
      await tx.prescription_tests.deleteMany({
        where: { prescriptionId: id },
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

      // Create new tests
      if (tests && tests.length > 0) {
        await tx.prescription_tests.createMany({
          data: tests.map((test) => ({
            prescriptionId: id,
            testTypeId: test.testTypeId,
            notes: test.notes,
            isOptional: test.isOptional || false,
          })),
        });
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
