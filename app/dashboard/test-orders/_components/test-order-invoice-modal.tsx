"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PrintButton } from "@/components/ui/print-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Spinner from "@/components/ui/spinner";
import { InvoicePrint, type InvoiceData } from "@/components/print/invoice-print";
import type { BillWithContext, PaymentMethod } from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LuCheck, LuPrinter } from "react-icons/lu";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

type TestOrderInvoiceModalProps = {
  billId: string;
  paymentMethods: PaymentMethod[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function TestOrderInvoiceModal({
  billId,
  paymentMethods,
  open,
  onOpenChange,
}: TestOrderInvoiceModalProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<BillWithContext | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const handleOpen = async () => {
    if (!billId) return;

    setIsLoading(true);
    try {
      const { data: result, error } =
        await safeClient.bills.getWithContextById(billId);

      if (error || !result) {
        toast.error(error?.message || "Failed to load invoice data");
        handleClose();
        return;
      }

      setData(result as BillWithContext);
    } catch {
      toast.error("Failed to load invoice data");
      handleClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setData(null);
    setPaymentMethod("");
    onOpenChange(false);
  };

  // Fetch data when modal opens
  if (open && !data && !isLoading && billId) {
    handleOpen();
  }

  // Handle payment submission
  const handleConfirmPayment = async () => {
    if (!data || !paymentMethod) {
      toast.error("Please select a payment method");
      return;
    }

    setIsSubmitting(true);

    const { error } = await safeClient.payments.create({
      billId: data.bill.id,
      amount: data.bill.dueAmount,
      paymentMethod,
    });

    if (error) {
      toast.error(error.message || "Failed to process payment");
    } else {
      toast.success("Payment confirmed successfully!");
      handleClose();
      router.refresh();
    }

    setIsSubmitting(false);
  };

  // Convert data to InvoiceData for printing
  const getInvoiceData = (): InvoiceData | null => {
    if (!data) return null;
    return {
      billNumber: data.bill.billNumber,
      billingDate: data.context.referenceDate,
      status: data.bill.status,
      totalAmount: data.bill.totalAmount,
      paidAmount: data.bill.paidAmount,
      dueAmount: data.bill.dueAmount,
      billItems: data.bill.billItems,
      payments: data.bill.payments,
      patient: {
        name: data.context.patient.name,
        patientId: data.context.patient.patientId,
      },
      doctor: data.context.doctor ? { name: data.context.doctor.name } : null,
      referenceNumber: data.context.referenceNumber,
    };
  };

  const isPaid = data?.bill.status === "PAID";
  const hasDue = (data?.bill.dueAmount ?? 0) > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>Invoice</span>
            {data && (
              <Badge variant="secondary" className="text-sm font-normal">
                #{data.bill.billNumber}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner />
          </div>
        ) : !data ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-destructive-foreground">
              No invoice data available
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Bill Information */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Bill Information</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Patient:</span>
                  <div className="font-medium">
                    {data.context.patient.name} (
                    {data.context.patient.patientId})
                  </div>
                </div>
                {data.context.doctor && (
                  <div>
                    <span className="text-muted-foreground">Doctor:</span>
                    <div className="font-medium">
                      {data.context.doctor.name}
                    </div>
                  </div>
                )}
                <div>
                  <span className="text-muted-foreground">Date:</span>
                  <div className="font-medium">
                    {format(new Date(data.context.referenceDate), "PPP")}
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground">Reference:</span>
                  <div className="text-sm font-medium">
                    {data.context.referenceNumber}
                  </div>
                </div>
              </div>
            </div>

            {/* Test Items */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Tests Ordered</h3>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Status:</span>
                  <Badge variant={isPaid ? "success" : "warning"}>
                    {data.bill.status}
                  </Badge>
                </div>
              </div>
              <div className="overflow-hidden rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="bg-muted">
                    <tr>
                      <th className="p-3 text-left">Test</th>
                      <th className="p-3 text-right">Qty</th>
                      <th className="p-3 text-right">Price</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.bill.billItems.map((item) => (
                      <tr key={item.id} className="border-t">
                        <td className="p-3">{item.itemName}</td>
                        <td className="p-3 text-right">{item.quantity}</td>
                        <td className="p-3 text-right">
                          ৳{item.unitPrice.toFixed(2)}
                        </td>
                        <td className="p-3 text-right">
                          ৳{item.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t bg-muted/50">
                    <tr>
                      <td colSpan={3} className="p-3 text-right font-semibold">
                        Total
                      </td>
                      <td className="p-3 text-right font-semibold">
                        ৳{data.bill.totalAmount.toFixed(2)}
                      </td>
                    </tr>
                    <tr className="border-t">
                      <td colSpan={3} className="p-3 text-right">
                        Paid
                      </td>
                      <td className="p-3 text-right text-green-600">
                        ৳{data.bill.paidAmount.toFixed(2)}
                      </td>
                    </tr>
                    <tr className="border-t">
                      <td colSpan={3} className="p-3 text-right font-semibold">
                        Due
                      </td>
                      <td className="p-3 text-right font-semibold text-destructive-foreground">
                        ৳{data.bill.dueAmount.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Payment History */}
            {data.bill.payments.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Payment History</h3>
                <div className="overflow-hidden rounded-lg border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted">
                      <tr>
                        <th className="p-3 text-left">Date</th>
                        <th className="p-3 text-left">Method</th>
                        <th className="p-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.bill.payments.map((payment) => (
                        <tr key={payment.id} className="border-t">
                          <td className="p-3">
                            {format(new Date(payment.paymentDate), "PPP")}
                          </td>
                          <td className="p-3">{payment.paymentMethod}</td>
                          <td className="p-3 text-right text-green-600">
                            ৳{payment.amount.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Paid Status - Compact Design */}
            {isPaid && (
              <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 dark:border-emerald-800 dark:bg-emerald-700/10">
                <div className="flex items-center gap-2">
                  <Badge variant="success">PAID</Badge>
                  <span className="text-sm text-emerald-700 dark:text-emerald-400">
                    Payment Completed
                  </span>
                </div>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  ৳{data.bill.totalAmount.toFixed(2)}
                </span>
              </div>
            )}

            {/* Pending Status - Payment Form */}
            {!isPaid && hasDue && (
              <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-700/10">
                <div className="flex items-center gap-2">
                  <Badge variant="warning">{data.bill.status}</Badge>
                  <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
                    Payment Required
                  </span>
                  <span className="ml-auto font-semibold text-amber-700 dark:text-amber-400">
                    ৳{data.bill.dueAmount.toFixed(2)}
                  </span>
                </div>

                {/* Payment Method Select */}
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger className="w-full bg-white dark:bg-zinc-900">
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentMethods.map((method) => (
                      <SelectItem key={method.id} value={method.name}>
                        {method.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <PrintButton
                contentRef={printRef}
                documentTitle={`Invoice-${data.bill.billNumber}`}
                variant="outline"
              >
                <LuPrinter className="icon" />
                Print
              </PrintButton>
              {!isPaid && hasDue && (
                <Button
                  onClick={handleConfirmPayment}
                  isLoading={isSubmitting}
                  disabled={!paymentMethod}
                >
                  <LuCheck className="icon" />
                  Confirm Payment
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Hidden print content */}
        {data && getInvoiceData() && (
          <div className="hidden">
            <InvoicePrint ref={printRef} data={getInvoiceData()!} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
