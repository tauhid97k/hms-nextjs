"use client";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Spinner from "@/components/ui/spinner";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useState } from "react";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

type TestOrder = {
  id: string;
  status: string;
  createdAt: Date | string;
  testType: {
    id: string;
    name: string;
    price: number;
    lab: { id: string; name: string } | null;
  };
};

type PrescriptionData = {
  prescriptionId: string | null;
  patient: { name: string; patientId: string } | null;
  doctor: { user: { name: string } } | null;
  testOrders: TestOrder[];
};

type TestStatusModalProps = {
  prescriptionId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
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

export function TestStatusModal({
  prescriptionId,
  open,
  onOpenChange,
}: TestStatusModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<PrescriptionData | null>(null);

  const handleOpen = async () => {
    if (!prescriptionId) return;

    setIsLoading(true);
    try {
      const { data: result, error } =
        await safeClient.testOrders.getByPrescription(prescriptionId);

      if (error || !result) {
        toast.error(error?.message || "Failed to load test status");
        handleClose();
        return;
      }

      // Transform the data
      const testOrders = result as unknown as Array<{
        id: string;
        status: string;
        createdAt: Date | string;
        testType: {
          id: string;
          name: string;
          price: number;
          lab: { id: string; name: string } | null;
        };
        prescription?: {
          prescriptionId: string | null;
          appointment?: {
            patient: { name: string; patientId: string } | null;
            doctor: { user: { name: string } } | null;
          } | null;
        } | null;
      }>;

      if (testOrders.length > 0) {
        const first = testOrders[0];
        setData({
          prescriptionId: first.prescription?.prescriptionId || null,
          patient: first.prescription?.appointment?.patient || null,
          doctor: first.prescription?.appointment?.doctor || null,
          testOrders: testOrders.map((t) => ({
            id: t.id,
            status: t.status,
            createdAt: t.createdAt,
            testType: t.testType,
          })),
        });
      } else {
        setData(null);
      }
    } catch {
      toast.error("Failed to load test status");
      handleClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setData(null);
    onOpenChange(false);
  };

  // Fetch data when modal opens
  if (open && !data && !isLoading && prescriptionId) {
    handleOpen();
  }

  // Calculate status summary
  const getStatusSummary = () => {
    if (!data?.testOrders) return {};
    const summary: Record<string, number> = {};
    data.testOrders.forEach((order) => {
      summary[order.status] = (summary[order.status] || 0) + 1;
    });
    return summary;
  };

  const statusSummary = getStatusSummary();
  const totalTests = data?.testOrders?.length || 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Test Status Overview</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Spinner />
          </div>
        ) : !data ? (
          <div className="flex h-40 items-center justify-center text-muted-foreground">
            No test orders found
          </div>
        ) : (
          <div className="space-y-4">
            {/* Prescription Info */}
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Prescription:</span>{" "}
                  <span className="font-medium">
                    {data.prescriptionId || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Patient:</span>{" "}
                  <span className="font-medium">
                    {data.patient?.name || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Patient ID:</span>{" "}
                  <span className="font-mono text-xs">
                    {data.patient?.patientId || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Doctor:</span>{" "}
                  <span className="font-medium">
                    {data.doctor?.user?.name || "—"}
                  </span>
                </div>
              </div>
            </div>

            {/* Status Summary */}
            <div className="rounded-lg border p-4">
              <h4 className="mb-3 text-sm font-medium">
                Status Summary ({totalTests} tests)
              </h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(statusSummary).map(([status, count]) => (
                  <Badge
                    key={status}
                    variant={statusVariants[status] || "secondary"}
                    className="gap-1"
                  >
                    {statusLabels[status]}: {count}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Individual Tests */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Test Details</h4>
              <div className="max-h-[300px] space-y-2 overflow-y-auto">
                {data.testOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="space-y-0.5">
                      <p className="font-medium">{order.testType.name}</p>
                      {order.testType.lab && (
                        <p className="text-xs text-muted-foreground">
                          {order.testType.lab.name}
                        </p>
                      )}
                    </div>
                    <Badge variant={statusVariants[order.status] || "secondary"}>
                      {statusLabels[order.status]}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
