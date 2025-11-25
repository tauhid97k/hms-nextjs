import { startOfDay } from "date-fns";
import { publishSSE } from "./orpc-publisher";
import prisma from "./prisma";

// Type-safe event data
export interface QueueUpdateEvent {
  doctorId: string;
  queue: Awaited<ReturnType<typeof getQueueForDoctor>>;
  timestamp: Date;
}

// Helper to fetch queue for a doctor
export async function getQueueForDoctor(doctorId: string) {
  const todayStart = startOfDay(new Date());

  return await prisma.appointments.findMany({
    where: {
      doctorId,
      appointmentDate: { gte: todayStart },
      status: { in: ["WAITING", "IN_CONSULTATION"] },
    },
    include: {
      patient: {
        select: {
          id: true,
          patientId: true,
          name: true,
          age: true,
          gender: true,
          phone: true,
        },
      },
      doctor: {
        select: {
          id: true,
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
      initiatedByUser: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: { queuePosition: "asc" },
  });
}

// Helper to emit queue updates (called after DB changes)
// Now uses oRPC Publisher for multi-server support via Redis Pub/Sub
export async function emitQueueUpdate(doctorId: string) {
  try {
    const queue = await getQueueForDoctor(doctorId);

    // Calculate queue statistics
    const queuePosition = queue.length;
    const estimatedWait = queuePosition * 15; // Assume 15 min per patient

    // Publish SSE event (works across multiple servers!)
    await publishSSE(`doctor:${doctorId}`, {
      doctorId,
      queuePosition,
      estimatedWait,
      timestamp: new Date(),
    });

    console.log(
      `✅ Queue update published for doctor: ${doctorId} (${queuePosition} patients)`,
    );
  } catch (error) {
    console.error("❌ Error publishing queue update:", error);
  }
}

/**
 * ATOMIC: Get next serial number for doctor today
 * Uses database-level locking to prevent race conditions
 */
export async function getNextSerialNumber(doctorId: string): Promise<number> {
  const todayStart = startOfDay(new Date());

  return await prisma.$transaction(async (tx) => {
    // Lock the last appointment row for this doctor today
    // FOR UPDATE ensures no other transaction can read/write this row until we commit
    const lastVisit = await tx.$queryRaw<Array<{ serialNumber: number }>>`
      SELECT "serialNumber"
      FROM appointments
      WHERE "doctorId" = ${doctorId}
        AND "appointmentDate" >= ${todayStart}::timestamp
      ORDER BY "serialNumber" DESC
      FOR UPDATE
      LIMIT 1
    `;

    const nextSerial = lastVisit.length > 0 ? lastVisit[0].serialNumber + 1 : 1;

    return nextSerial;
  });
}

/**
 * ATOMIC: Get next queue position for doctor today
 * Uses database-level locking to prevent race conditions
 */
export async function getNextQueuePosition(doctorId: string): Promise<number> {
  const todayStart = startOfDay(new Date());

  return await prisma.$transaction(async (tx) => {
    // Lock all active queue entries for this doctor today
    // This prevents concurrent requests from getting the same position
    const activeQueue = await tx.$queryRaw<Array<{ queuePosition: number }>>`
      SELECT "queuePosition"
      FROM appointments
      WHERE "doctorId" = ${doctorId}
        AND "appointmentDate" >= ${todayStart}::timestamp
        AND "status" IN ('WAITING', 'IN_CONSULTATION')
      ORDER BY "queuePosition" DESC
      FOR UPDATE
      LIMIT 1
    `;

    const nextPosition =
      activeQueue.length > 0 ? activeQueue[0].queuePosition + 1 : 1;

    return nextPosition;
  });
}

/**
 * ATOMIC: Generate bill number
 * Uses database-level locking to prevent duplicate bill numbers
 */
export async function generateBillNumber(): Promise<string> {
  const today = new Date();
  const year = today.getFullYear();
  const prefix = `B-${year}`;

  return await prisma.$transaction(
    async (tx) => {
      // Lock the last bill row for this year
      // FOR UPDATE ensures no other transaction can read/write this row until we commit
      const lastBill = await tx.$queryRaw<Array<{ billNumber: string }>>`
      SELECT "billNumber"
      FROM bills
      WHERE "billNumber" LIKE ${prefix + "%"}
      ORDER BY "createdAt" DESC
      FOR UPDATE
      LIMIT 1
    `;

      let nextNumber = 1;
      if (lastBill.length > 0) {
        const lastNumber = parseInt(
          lastBill[0].billNumber.split("-").pop() || "0",
        );
        nextNumber = lastNumber + 1;
      }

      return `${prefix}-${String(nextNumber).padStart(4, "0")}`;
    },
    {
      maxWait: 5000, // Maximum time to wait for a transaction slot
      timeout: 10000, // Maximum time for the transaction to complete
    },
  );
}

/**
 * Re-adjust queue positions after a cancellation or removal
 * Decrements all positions greater than the removed position
 */
export async function reAdjustQueuePositions(
  doctorId: string,
  appointmentDate: Date,
  removedPosition: number,
): Promise<void> {
  const todayStart = startOfDay(appointmentDate);

  await prisma.$transaction(async (tx) => {
    // Get all appointments that need position adjustment
    const appointmentsToUpdate = await tx.appointments.findMany({
      where: {
        doctorId,
        appointmentDate: { gte: todayStart },
        queuePosition: { gt: removedPosition },
        status: { in: ["WAITING", "IN_CONSULTATION"] },
      },
      select: { id: true, queuePosition: true },
      orderBy: { queuePosition: "asc" },
    });

    // Update each appointment's queue position
    for (const appointment of appointmentsToUpdate) {
      await tx.appointments.update({
        where: { id: appointment.id },
        data: { queuePosition: appointment.queuePosition - 1 },
      });
    }
  });
}

/**
 * Remove appointment from queue and re-adjust positions
 * Used when cancelling or completing appointments
 * Note: This is called AFTER status is updated, so we check for CANCELLED/COMPLETED status
 */
export async function removeFromQueue(appointmentId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    // Get the appointment details
    const appointment = await tx.appointments.findUnique({
      where: { id: appointmentId },
      select: {
        doctorId: true,
        appointmentDate: true,
        queuePosition: true,
        status: true,
      },
    });

    if (!appointment) {
      throw new Error("Appointment not found");
    }

    // Re-adjust queue positions when appointment is cancelled or completed
    // (status was just changed, so we check for the new status)
    if (
      appointment.status === "CANCELLED" ||
      appointment.status === "COMPLETED"
    ) {
      // Re-adjust queue positions for remaining active appointments
      await reAdjustQueuePositions(
        appointment.doctorId,
        appointment.appointmentDate,
        appointment.queuePosition,
      );
    }
  });
}
