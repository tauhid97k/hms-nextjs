import prisma from "@/lib/prisma";
import { ORPCError } from "@orpc/server";
import { array, number, object, string } from "yup";
import { protectedOS } from "./context";

// Create payment schema
const createPaymentSchema = object({
  billId: string().required("Bill ID is required"),
  amount: number()
    .required("Amount is required")
    .positive("Amount must be positive"),
  paymentMethod: string().required("Payment method is required"),
  transactionId: string().optional().nullable(),
  notes: string().optional().nullable(),
});

// Create payment and update bill
export const createPayment = protectedOS
  .route({
    method: "POST",
    path: "/payments",
    summary: "Create a payment and update bill status",
  })
  .input(createPaymentSchema)
  .handler(async ({ input, context }) => {
    // Get bill details
    const bill = await prisma.bills.findUnique({
      where: { id: input.billId },
    });

    if (!bill) {
      throw new ORPCError("NOT_FOUND", { message: "Bill not found" });
    }

    // Security check: Prevent payment on already paid bills
    if (bill.status === "PAID") {
      throw new ORPCError("BAD_REQUEST", { message: "Already Paid" });
    }

    // Validate payment amount
    if (input.amount > bill.dueAmount) {
      throw new ORPCError("BAD_REQUEST", {
        message: `Payment amount (${input.amount}) cannot exceed due amount (${bill.dueAmount})`,
      });
    }

    // Transaction: Create payment + Update bill + Log event
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create payment record
      const payment = await tx.payments.create({
        data: {
          billId: input.billId,
          amount: input.amount,
          paymentMethod: input.paymentMethod,
          initiatedBy: context.user.id,
          transactionId: input.transactionId || null,
          notes: input.notes || null,
          status: "success",
        },
      });

      // 2. Update bill
      const newPaidAmount = bill.paidAmount + input.amount;
      const newDueAmount = bill.dueAmount - input.amount;
      const newStatus =
        newDueAmount === 0
          ? "PAID"
          : newDueAmount < bill.totalAmount
            ? "PARTIAL"
            : "PENDING";

      const updatedBill = await tx.bills.update({
        where: { id: input.billId },
        data: {
          paidAmount: newPaidAmount,
          dueAmount: newDueAmount,
          status: newStatus,
        },
      });

      return { payment, bill: updatedBill };
    });

    return result;
  });

// Bulk payment schema - pay multiple bills at once
const bulkPaymentSchema = object({
  billIds: array(string().required())
    .min(1, "At least one bill is required")
    .required("Bill IDs are required"),
  paymentMethod: string().required("Payment method is required"),
});

/**
 * Create bulk payment for multiple bills
 * Used when paying all unpaid bills for a prescription at once
 */
export const createBulkPayment = protectedOS
  .route({
    method: "POST",
    path: "/payments/bulk",
    summary: "Pay multiple bills at once",
  })
  .input(bulkPaymentSchema)
  .handler(async ({ input, context }) => {
    // Get all bills
    const bills = await prisma.bills.findMany({
      where: { id: { in: input.billIds } },
    });

    if (bills.length !== input.billIds.length) {
      throw new ORPCError("NOT_FOUND", { message: "Some bills not found" });
    }

    // Check all bills are unpaid
    const alreadyPaid = bills.filter((b) => b.status === "PAID");
    if (alreadyPaid.length > 0) {
      throw new ORPCError("BAD_REQUEST", {
        message: `Some bills are already paid: ${alreadyPaid.map((b) => b.billNumber).join(", ")}`,
      });
    }

    // Calculate total due
    const totalDue = bills.reduce((sum, b) => sum + b.dueAmount, 0);

    // Process all payments in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const payments = [];
      const updatedBills = [];

      for (const bill of bills) {
        // Create payment record
        const payment = await tx.payments.create({
          data: {
            billId: bill.id,
            amount: bill.dueAmount,
            paymentMethod: input.paymentMethod,
            initiatedBy: context.user.id,
            status: "success",
          },
        });
        payments.push(payment);

        // Update bill to PAID
        const updatedBill = await tx.bills.update({
          where: { id: bill.id },
          data: {
            paidAmount: bill.totalAmount,
            dueAmount: 0,
            status: "PAID",
          },
        });
        updatedBills.push(updatedBill);
      }

      return { payments, bills: updatedBills, totalPaid: totalDue };
    });

    return result;
  });
