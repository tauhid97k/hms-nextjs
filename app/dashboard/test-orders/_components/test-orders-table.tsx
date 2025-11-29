"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import type { PaginatedData, PaymentMethod } from "@/lib/dataTypes";
import { formatDate } from "@/lib/date-format";
import { ColumnDef } from "@tanstack/react-table";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  LuClipboardList,
  LuEllipsisVertical,
  LuFileText,
  LuPlus,
} from "react-icons/lu";
import { useDebounceCallback } from "usehooks-ts";
import { CreateTestOrderModal } from "./create-test-order-modal";
import { TestStatusModal } from "./test-status-modal";
import { ViewOrdersModal } from "./view-orders-modal";

// Grouped test order type (by prescription)
type GroupedByPrescription = {
  id: string; // prescription internal id
  prescriptionId: string | null; // human-readable prescription ID
  patient: {
    id: string;
    patientId: string;
    name: string;
  } | null;
  doctor: {
    id: string;
    user: { name: string };
  } | null;
  orderCount: number;
  testCount: number;
  lastOrderDate: Date | string | null;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paidCount: number;
  unpaidCount: number;
  paymentStatus: "PAID" | "PARTIAL" | "PENDING";
};

interface TestOrdersTableProps {
  initialData: PaginatedData<GroupedByPrescription>;
  paymentMethods: PaymentMethod[];
}

const statusVariants: Record<
  string,
  "default" | "secondary" | "success" | "warning" | "destructive"
> = {
  PENDING: "warning",
  PARTIAL: "secondary",
  PAID: "success",
};

export function TestOrdersTable({
  initialData,
  paymentMethods,
}: TestOrdersTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || "",
  );
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [viewOrdersModalOpen, setViewOrdersModalOpen] = useState(false);
  const [testStatusModalOpen, setTestStatusModalOpen] = useState(false);
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState<string>("");

  const params = new URLSearchParams(searchParams.toString());

  const debouncedSearch = useDebounceCallback((value: string) => {
    if (value) {
      params.set("search", value);
    } else {
      params.delete("search");
    }
    params.set("page", "1");
    router.push(`?${params.toString()}`, { scroll: false });
  }, 300);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    debouncedSearch(value);
  };

  const handlePageChange = (page: string) => {
    params.set("page", page);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleLimitChange = (limit: string) => {
    params.set("limit", limit);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const columns: ColumnDef<GroupedByPrescription>[] = [
    {
      accessorKey: "prescriptionId",
      header: "Prescription ID",
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.original.prescriptionId}</span>
      ),
    },
    {
      accessorKey: "patient.name",
      header: "Patient",
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p className="font-medium">{row.original.patient?.name || "—"}</p>
          <p className="text-sm text-muted-foreground">
            {row.original.patient?.patientId || ""}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "orderCount",
      header: "Orders",
      cell: ({ row }) => (
        <Badge variant="secondary">
          {row.original.orderCount} order{row.original.orderCount !== 1 ? "s" : ""}
        </Badge>
      ),
    },
    {
      accessorKey: "lastOrderDate",
      header: "Last Order",
      cell: ({ row }) => (
        <p className="text-sm">
          {row.original.lastOrderDate
            ? formatDate(row.original.lastOrderDate)
            : "—"}
        </p>
      ),
    },
    {
      accessorKey: "paymentStatus",
      header: "Payment",
      cell: ({ row }) => {
        const { paymentStatus, paidCount, orderCount } = row.original;
        return (
          <div className="space-y-1">
            <Badge variant={statusVariants[paymentStatus] || "secondary"}>
              {paymentStatus}
            </Badge>
            {orderCount > 1 && (
              <p className="text-xs text-muted-foreground">
                {paidCount}/{orderCount} paid
              </p>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "totalAmount",
      header: "Amount",
      cell: ({ row }) => (
        <div className="space-y-0.5 text-sm">
          <p className="font-medium">৳{row.original.totalAmount.toFixed(2)}</p>
          {row.original.dueAmount > 0 && (
            <p className="text-destructive-foreground">
              Due: ৳{row.original.dueAmount.toFixed(2)}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const prescription = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="size-8 p-0" suppressHydrationWarning>
                <span className="sr-only">Open menu</span>
                <LuEllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setSelectedPrescriptionId(prescription.id);
                  setViewOrdersModalOpen(true);
                }}
              >
                <LuFileText className="h-4 w-4" />
                View Orders
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSelectedPrescriptionId(prescription.id);
                  setTestStatusModalOpen(true);
                }}
              >
                <LuClipboardList className="h-4 w-4" />
                Status
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium">Test Orders</h1>
        <Button onClick={() => setCreateModalOpen(true)}>
          <LuPlus />
          Create Order
        </Button>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <div className="mb-6 flex items-center gap-4">
          <Input
            type="search"
            placeholder="Search by patient, test..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="max-w-xs"
          />
        </div>
        <DataTable columns={columns} data={initialData.data} />
        <Pagination
          meta={initialData.meta}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      </div>

      {/* Create Test Order Modal */}
      <CreateTestOrderModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        paymentMethods={paymentMethods}
      />

      {/* View Orders Modal */}
      <ViewOrdersModal
        prescriptionId={selectedPrescriptionId}
        paymentMethods={paymentMethods}
        open={viewOrdersModalOpen}
        onOpenChange={setViewOrdersModalOpen}
      />

      {/* Test Status Modal */}
      <TestStatusModal
        prescriptionId={selectedPrescriptionId}
        open={testStatusModalOpen}
        onOpenChange={setTestStatusModalOpen}
      />
    </>
  );
}
