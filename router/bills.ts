import prisma from "@/lib/prisma";
import { ORPCError } from "@orpc/server";
import { number, object, string } from "yup";
import { BillableType, BillStatus, Prisma } from "../prisma/generated/client";
import { os } from "./context";

// Valid billable types
const BILLABLE_TYPES = ["APPOINTMENT", "TEST", "HOSPITALIZATION"] as const;

// Get all bills with pagination and filters
export const getBills = os
  .route({
    method: "GET",
    path: "/bills",
    summary: "Get all bills",
  })
  .input(
    object({
      page: number().default(1).min(1),
      limit: number().default(10).min(1).max(100),
      status: string()
        .oneOf(["PENDING", "PARTIAL", "PAID", "REFUNDED", "CANCELLED", "DUE"])
        .optional(),
      billableType: string()
        .oneOf([...BILLABLE_TYPES])
        .optional(),
      search: string().optional(),
    }),
  )
  .handler(async ({ input }) => {
    const { page, limit, status, billableType, search } = input;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.billsWhereInput = {};

    // Handle status filter
    if (status) {
      if (status === "DUE") {
        where.dueAmount = { gt: 0 };
      } else {
        where.status = status as BillStatus;
      }
    }

    if (billableType) where.billableType = billableType as BillableType;

    // Search by bill number
    if (search) {
      where.billNumber = { contains: search, mode: "insensitive" as const };
    }

    const [bills, total] = await prisma.$transaction([
      prisma.bills.findMany({
        where,
        include: {
          billItems: true,
          payments: {
            select: {
              id: true,
              amount: true,
              paymentMethod: true,
              paymentDate: true,
              transactionId: true,
            },
          },
        },
        orderBy: { billingDate: "desc" },
        skip,
        take: limit,
      }),
      prisma.bills.count({ where }),
    ]);

    return {
      data: bills,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

// Get bill with full context by billableType and billableId
export const getBillWithContext = os
  .route({
    method: "GET",
    path: "/bills/context",
    summary: "Get bill with context by billable type and ID",
  })
  .input(
    object({
      billableType: string()
        .oneOf([...BILLABLE_TYPES])
        .required(),
      billableId: string().required(),
    }),
  )
  .handler(async ({ input }) => {
    const { billableType, billableId } = input;

    // First validate the entity exists based on type
    let entityContext: {
      patient: { id: string; patientId: string; name: string; phone: string };
      doctor: { id: string; name: string } | null;
      appointment: {
        id: string;
        appointmentDate: Date;
        appointmentReason: string | null;
      } | null;
      referenceNumber: string;
      referenceDate: Date;
    } | null = null;

    if (billableType === "APPOINTMENT") {
      const appointment = await prisma.appointments.findUnique({
        where: { id: billableId },
        include: {
          patient: {
            select: { id: true, patientId: true, name: true, phone: true },
          },
          doctor: {
            select: {
              id: true,
              user: { select: { name: true } },
            },
          },
        },
      });

      if (!appointment) {
        throw new ORPCError("NOT_FOUND", {
          message: "Invalid entity: Appointment not found",
        });
      }

      entityContext = {
        patient: appointment.patient,
        doctor: appointment.doctor
          ? { id: appointment.doctor.id, name: appointment.doctor.user.name }
          : null,
        appointment: {
          id: appointment.id,
          appointmentDate: appointment.appointmentDate,
          appointmentReason: appointment.appointmentReason,
        },
        referenceNumber: `APT-${appointment.serialNumber}`,
        referenceDate: appointment.appointmentDate,
      };
    } else if (billableType === "TEST") {
      // TEST bills are linked to prescriptions
      const prescription = await prisma.prescriptions.findUnique({
        where: { id: billableId },
        include: {
          appointment: {
            include: {
              patient: {
                select: { id: true, patientId: true, name: true, phone: true },
              },
              doctor: {
                select: {
                  id: true,
                  user: { select: { name: true } },
                },
              },
            },
          },
        },
      });

      if (!prescription) {
        throw new ORPCError("NOT_FOUND", {
          message: "Invalid entity: Prescription not found",
        });
      }

      entityContext = {
        patient: prescription.appointment.patient,
        doctor: prescription.appointment.doctor
          ? {
              id: prescription.appointment.doctor.id,
              name: prescription.appointment.doctor.user.name,
            }
          : null,
        appointment: {
          id: prescription.appointment.id,
          appointmentDate: prescription.appointment.appointmentDate,
          appointmentReason: prescription.appointment.appointmentReason,
        },
        referenceNumber: prescription.prescriptionId || prescription.id,
        referenceDate: prescription.createdAt,
      };
    } else if (billableType === "HOSPITALIZATION") {
      // TODO: Implement when hospitalization feature is added
      throw new ORPCError("NOT_IMPLEMENTED", {
        message: "Hospitalization billing not yet implemented",
      });
    }

    if (!entityContext) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Invalid entity: Unknown billable type",
      });
    }

    // Fetch the most recent bill for this entity
    const bill = await prisma.bills.findFirst({
      where: {
        billableType: billableType as BillableType,
        billableId,
      },
      orderBy: { createdAt: "desc" },
      include: {
        billItems: true,
        payments: {
          include: {
            initiatedByUser: {
              select: { name: true },
            },
          },
          orderBy: { paymentDate: "desc" },
        },
      },
    });

    if (!bill) {
      throw new ORPCError("NOT_FOUND", {
        message: "Invalid entity: Bill not found for this entity",
      });
    }

    return {
      bill,
      context: entityContext,
    };
  });

// Get bill with context by bill ID (for invoice modal)
export const getBillWithContextById = os
  .route({
    method: "GET",
    path: "/bills/:id/with-context",
    summary: "Get bill with context by bill ID",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    // First get the bill
    const bill = await prisma.bills.findUnique({
      where: { id: input },
      include: {
        billItems: true,
        payments: {
          include: {
            initiatedByUser: {
              select: { name: true },
            },
          },
          orderBy: { paymentDate: "desc" },
        },
      },
    });

    if (!bill) {
      throw new ORPCError("NOT_FOUND", { message: "Bill not found" });
    }

    // Build context based on billableType
    let entityContext: {
      patient: { id: string; patientId: string; name: string; phone: string };
      doctor: { id: string; name: string } | null;
      appointment: {
        id: string;
        appointmentDate: Date;
        appointmentReason: string | null;
      } | null;
      referenceNumber: string;
      referenceDate: Date;
    } | null = null;

    if (bill.billableType === "APPOINTMENT") {
      const appointment = await prisma.appointments.findUnique({
        where: { id: bill.billableId },
        include: {
          patient: {
            select: { id: true, patientId: true, name: true, phone: true },
          },
          doctor: {
            select: {
              id: true,
              user: { select: { name: true } },
            },
          },
        },
      });

      if (appointment) {
        entityContext = {
          patient: appointment.patient,
          doctor: appointment.doctor
            ? { id: appointment.doctor.id, name: appointment.doctor.user.name }
            : null,
          appointment: {
            id: appointment.id,
            appointmentDate: appointment.appointmentDate,
            appointmentReason: appointment.appointmentReason,
          },
          referenceNumber: `APT-${appointment.serialNumber}`,
          referenceDate: appointment.appointmentDate,
        };
      }
    } else if (bill.billableType === "TEST") {
      const prescription = await prisma.prescriptions.findUnique({
        where: { id: bill.billableId },
        include: {
          appointment: {
            include: {
              patient: {
                select: { id: true, patientId: true, name: true, phone: true },
              },
              doctor: {
                select: {
                  id: true,
                  user: { select: { name: true } },
                },
              },
            },
          },
        },
      });

      if (prescription) {
        entityContext = {
          patient: prescription.appointment.patient,
          doctor: prescription.appointment.doctor
            ? {
                id: prescription.appointment.doctor.id,
                name: prescription.appointment.doctor.user.name,
              }
            : null,
          appointment: {
            id: prescription.appointment.id,
            appointmentDate: prescription.appointment.appointmentDate,
            appointmentReason: prescription.appointment.appointmentReason,
          },
          referenceNumber: prescription.prescriptionId || prescription.id,
          referenceDate: prescription.createdAt,
        };
      }
    }

    if (!entityContext) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Could not load context for this bill",
      });
    }

    return {
      bill,
      context: entityContext,
    };
  });

// Get bill by ID with full details
export const getBill = os
  .route({
    method: "GET",
    path: "/bills/:id",
    summary: "Get bill by ID",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const bill = await prisma.bills.findUnique({
      where: { id: input },
      include: {
        billItems: true,
        payments: {
          include: {
            initiatedByUser: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!bill) {
      throw new ORPCError("NOT_FOUND", { message: "Bill not found" });
    }

    return bill;
  });

// Update bill status
export const updateBillStatus = os
  .route({
    method: "PATCH",
    path: "/bills/:id/status",
    summary: "Update bill status",
  })
  .input(
    object({
      id: string().required(),
      status: string()
        .oneOf(["PENDING", "PARTIAL", "PAID", "REFUNDED", "CANCELLED"])
        .required(),
    }),
  )
  .handler(async ({ input }) => {
    const bill = await prisma.bills.update({
      where: { id: input.id },
      data: {
        status: input.status as BillStatus,
      },
    });

    return bill;
  });
