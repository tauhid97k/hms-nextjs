"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Spinner from "@/components/ui/spinner";
import type { PaymentMethod } from "@/lib/dataTypes";
import { formatDate } from "@/lib/date-format";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuCheck, LuFileText } from "react-icons/lu";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

// Types for the orders data
type OrderTest = {
  id: string;
  name: string;
  lab: string | null;
  price: number;
  status: string;
};

type OrderBill = {
  id: string;
  billNumber: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  status: string;
  createdAt: Date | string;
  tests: OrderTest[];
  payments: Array<{
    id: string;
    amount: number;
    paymentMethod: string;
    paymentDate: Date | string;
  }>;
};

type OrdersData = {
  prescription: {
    id: string;
    prescriptionId: string;
    patient: { id: string; patientId: string; name: string; phone: string } | null;
    doctor: { id: string; user: { name: string } } | null;
    totalTests: number;
    orderedTests: number;
  };
  bills: OrderBill[];
  summary: {
    totalAmount: number;
    paidAmount: number;
    dueAmount: number;
    orderCount: number;
    paidCount: number;
    unpaidCount: number;
    unpaidBillIds: string[];
  };
};

type ViewOrdersModalProps = {
  prescriptionId: string;
  paymentMethods: PaymentMethod[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ViewOrdersModal({
  prescriptionId,
  paymentMethods,
  open,
  onOpenChange,
}: ViewOrdersModalProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<OrdersData | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpen = async () => {
    if (!prescriptionId) return;

    setIsLoading(true);
    try {
      const { data: result, error } =
        await safeClient.testOrders.getOrdersForPrescription(prescriptionId);

      if (error || !result) {
        toast.error(error?.message || "Failed to load orders");
        handleClose();
        return;
      }

      setData(result as OrdersData);
    } catch {
      toast.error("Failed to load orders");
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
  if (open && !data && !isLoading && prescriptionId) {
    handleOpen();
  }

  // Handle bulk payment
  const handleConfirmPayment = async () => {
    if (!data || !paymentMethod || data.summary.unpaidBillIds.length === 0) {
      toast.error("Please select a payment method");
      return;
    }

    setIsSubmitting(true);

    const { error } = await safeClient.payments.createBulk({
      billIds: data.summary.unpaidBillIds,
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

  // Handle print (placeholder)
  const handlePrint = () => {
    toast.info("Print functionality coming soon");
  };

  // Handle individual invoice print (placeholder)
  const handlePrintInvoice = (billNumber: string) => {
    toast.info(`Print invoice ${billNumber} - coming soon`);
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "PAID":
        return "success";
      case "PARTIAL":
        return "secondary";
      case "PENDING":
        return "warning";
      default:
        return "secondary";
    }
  };

  const hasUnpaid = data && data.summary.unpaidCount > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>Orders</span>
            {data && (
              <Badge variant="secondary" className="text-sm font-normal">
                {data.prescription.prescriptionId}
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
              No orders data available
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Patient Info */}
            <div className="flex items-center justify-between text-sm">
              <div>
                <span className="text-muted-foreground">Patient: </span>
                <span className="font-medium">
                  {data.prescription.patient?.name} ({data.prescription.patient?.patientId})
                </span>
              </div>
              {data.prescription.doctor && (
                <div>
                  <span className="text-muted-foreground">Doctor: </span>
                  <span className="font-medium">
                    {data.prescription.doctor.user.name}
                  </span>
                </div>
              )}
            </div>

            {/* Summary */}
            <div className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3">
              <div className="flex items-center gap-4 text-sm">
                <span>
                  <span className="font-semibold">{data.summary.orderCount}</span> order(s)
                </span>
                <span className="text-muted-foreground">|</span>
                <span className="text-emerald-600">
                  <span className="font-semibold">{data.summary.paidCount}</span> paid
                </span>
                {data.summary.unpaidCount > 0 && (
                  <>
                    <span className="text-muted-foreground">|</span>
                    <span className="text-amber-600">
                      <span className="font-semibold">{data.summary.unpaidCount}</span> unpaid
                    </span>
                  </>
                )}
              </div>
              <div className="text-right text-sm">
                <div>
                  Total: <span className="font-semibold">৳{data.summary.totalAmount.toFixed(2)}</span>
                </div>
                {data.summary.dueAmount > 0 && (
                  <div className="text-amber-600">
                    Due: <span className="font-semibold">৳{data.summary.dueAmount.toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Orders List */}
            <div className="max-h-[300px] space-y-3 overflow-y-auto">
              {data.bills.map((bill) => (
                <div
                  key={bill.id}
                  className="rounded-lg border bg-card p-3"
                >
                  {/* Bill Header */}
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-medium">
                        {bill.billNumber}
                      </span>
                      <Badge variant={getStatusVariant(bill.status)} className="text-xs">
                        {bill.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        {formatDate(bill.createdAt)}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2"
                        onClick={() => handlePrintInvoice(bill.billNumber)}
                      >
                        <LuFileText className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Tests */}
                  <div className="space-y-1">
                    {bill.tests.map((test) => (
                      <div
                        key={test.id}
                        className="flex items-center justify-between text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span>{test.name}</span>
                          {test.lab && (
                            <span className="text-xs text-muted-foreground">
                              ({test.lab})
                            </span>
                          )}
                        </div>
                        <span className="font-medium">৳{test.price.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Bill Total */}
                  <div className="mt-2 flex items-center justify-between border-t pt-2 text-sm">
                    <span className="font-medium">Total</span>
                    <span className="font-semibold">৳{bill.totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Payment Section - Only if unpaid */}
            {hasUnpaid && (
              <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-700/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="warning">Payment Required</Badge>
                    <span className="text-sm text-amber-700 dark:text-amber-400">
                      {data.summary.unpaidCount} unpaid order(s)
                    </span>
                  </div>
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    ৳{data.summary.dueAmount.toFixed(2)}
                  </span>
                </div>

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

            {/* Paid Status */}
            {!hasUnpaid && data.summary.orderCount > 0 && (
              <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 dark:border-emerald-800 dark:bg-emerald-700/10">
                <div className="flex items-center gap-2">
                  <Badge variant="success">PAID</Badge>
                  <span className="text-sm text-emerald-700 dark:text-emerald-400">
                    All orders paid
                  </span>
                </div>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  ৳{data.summary.totalAmount.toFixed(2)}
                </span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button variant="outline" onClick={handlePrint}>
                <Printer />
                Print
              </Button>
              {hasUnpaid && (
                <Button
                  onClick={handleConfirmPayment}
                  isLoading={isSubmitting}
                  disabled={!paymentMethod}
                >
                  <LuCheck />
                  Confirm Payment
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
