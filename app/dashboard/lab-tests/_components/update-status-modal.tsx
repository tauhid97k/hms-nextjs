"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

type TestOrder = {
  id: string;
  status: string;
  testType: {
    id: string;
    name: string;
    lab: { id: string; name: string } | null;
  };
  appointment: {
    patient: {
      id: string;
      patientId: string;
      name: string;
    };
  } | null;
};

type UpdateStatusModalProps = {
  testOrder: TestOrder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Valid status transitions (manual)
// ORDERED ↔ IN_PROGRESS (can go back if not ready)
// IN_REVIEW is set automatically when report is submitted
// IN_REVIEW → COMPLETED (approve) or NEEDS_REVISION (reject)
// NEEDS_REVISION → IN_PROGRESS (back to work)
// COMPLETED → RELEASED → DELIVERED
const statusFlow: Record<string, string[]> = {
  ORDERED: ["IN_PROGRESS"],
  IN_PROGRESS: ["ORDERED"], // Can go back to ordered if not ready to start
  IN_REVIEW: ["COMPLETED", "NEEDS_REVISION"], // Approve or Reject (only shown to reviewer)
  NEEDS_REVISION: ["IN_PROGRESS"], // Back to work
  COMPLETED: ["RELEASED"],
  RELEASED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const statusLabels: Record<string, string> = {
  ORDERED: "Ordered",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  NEEDS_REVISION: "Needs Revision",
  COMPLETED: "Completed",
  RELEASED: "Released",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const statusVariants: Record<
  string,
  "default" | "secondary" | "success" | "warning" | "destructive"
> = {
  ORDERED: "default",
  IN_PROGRESS: "warning",
  IN_REVIEW: "warning",
  NEEDS_REVISION: "destructive",
  COMPLETED: "success",
  RELEASED: "success",
  DELIVERED: "success",
  CANCELLED: "destructive",
};

export function UpdateStatusModal({
  testOrder,
  open,
  onOpenChange,
}: UpdateStatusModalProps) {
  const router = useRouter();
  const [newStatus, setNewStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setNewStatus("");
    onOpenChange(false);
  };

  const handleSubmit = async () => {
    if (!testOrder || !newStatus) {
      toast.error("Please select a new status");
      return;
    }

    setIsSubmitting(true);

    const { error } = await safeClient.testOrders.updateStatus({
      id: testOrder.id,
      status: newStatus as
        | "ORDERED"
        | "IN_PROGRESS"
        | "IN_REVIEW"
        | "NEEDS_REVISION"
        | "COMPLETED"
        | "RELEASED"
        | "DELIVERED"
        | "CANCELLED",
    });

    if (error) {
      toast.error(error.message || "Failed to update status");
    } else {
      toast.success(`Status updated to ${statusLabels[newStatus]}`);
      handleClose();
      router.refresh();
    }

    setIsSubmitting(false);
  };

  if (!testOrder) return null;

  const availableStatuses = statusFlow[testOrder.status] || [];
  const canUpdate = availableStatuses.length > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Test Status</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Test Info */}
          <div className="rounded-lg border p-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">{testOrder.testType.name}</span>
                <Badge variant={statusVariants[testOrder.status]}>
                  {statusLabels[testOrder.status]}
                </Badge>
              </div>
              {testOrder.testType.lab && (
                <p className="text-sm text-muted-foreground">
                  Lab: {testOrder.testType.lab.name}
                </p>
              )}
              {testOrder.appointment?.patient && (
                <p className="text-sm text-muted-foreground">
                  Patient: {testOrder.appointment.patient.name} (
                  {testOrder.appointment.patient.patientId})
                </p>
              )}
            </div>
          </div>

          {/* Status Selection */}
          {canUpdate ? (
            <div className="flex flex-col gap-2">
              <FieldLabel>New Status</FieldLabel>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select new status" />
                </SelectTrigger>
                <SelectContent>
                  {availableStatuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {statusLabels[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-400">
              This test is in its final state and cannot be updated further.
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            {canUpdate && (
              <Button
                onClick={handleSubmit}
                isLoading={isSubmitting}
                disabled={!newStatus}
              >
                Update Status
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
