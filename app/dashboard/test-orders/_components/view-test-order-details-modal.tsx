"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

type TestOrderDetail = {
  id: string;
  status: string;
  priority: string;
  testType: {
    id: string;
    name: string;
    price: number;
    lab: { id: string; name: string } | null;
  };
  prescriptionTest: {
    notes: string | null;
  } | null;
  result: {
    id: string;
    status: string;
  } | null;
};

type ViewTestOrderDetailsModalProps = {
  billId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ViewTestOrderDetailsModal({
  billId,
  open,
  onOpenChange,
}: ViewTestOrderDetailsModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [testOrders, setTestOrders] = useState<TestOrderDetail[]>([]);

  const handleOpen = async () => {
    if (!billId) return;

    setIsLoading(true);
    try {
      const { data, error } = await safeClient.testOrders.getByBill(billId);

      if (error || !data) {
        toast.error(error?.message || "Failed to load test orders");
        handleClose();
        return;
      }

      setTestOrders(data as unknown as TestOrderDetail[]);
    } catch {
      toast.error("Failed to load test orders");
      handleClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setTestOrders([]);
    onOpenChange(false);
  };

  // Fetch data when modal opens
  if (open && testOrders.length === 0 && !isLoading && billId) {
    handleOpen();
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "success";
      case "IN_PROGRESS":
        return "warning";
      case "CANCELLED":
        return "destructive";
      default:
        return "secondary";
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Test Order Details</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner />
          </div>
        ) : testOrders.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">No tests found</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="p-3 text-left">Test</th>
                    <th className="p-3 text-left">Lab</th>
                    <th className="p-3 text-right">Price</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {testOrders.map((order) => (
                    <tr key={order.id} className="border-t">
                      <td className="p-3">
                        <p className="font-medium">{order.testType.name}</p>
                        {order.prescriptionTest?.notes && (
                          <p className="text-xs text-muted-foreground">
                            {order.prescriptionTest.notes}
                          </p>
                        )}
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {order.testType.lab?.name || "—"}
                      </td>
                      <td className="p-3 text-right">
                        ৳{(order.testType.price || 0).toFixed(2)}
                      </td>
                      <td className="p-3 text-center">
                        <Badge variant={getStatusVariant(order.status)}>
                          {order.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <Button variant="outline" onClick={handleClose}>
                Close
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
