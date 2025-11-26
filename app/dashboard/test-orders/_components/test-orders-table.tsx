"use client";

import { PatientInvoiceModal } from "@/components/composables/patient-invoice-modal";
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
import { LuEllipsisVertical, LuEye, LuFileText, LuPlus } from "react-icons/lu";
import { useDebounceCallback } from "usehooks-ts";
import { CreateTestOrderModal } from "./create-test-order-modal";
import { ViewTestOrderDetailsModal } from "./view-test-order-details-modal";

// Grouped test order type (by bill)
type GroupedTestOrder = {
  id: string; // bill id
  billNumber: string;
  billableId: string; // internal prescription ID for invoice
  prescriptionId: string | null; // human-readable prescription ID
  patient: {
    id: string;
    patientId: string;
    name: string;
  };
  doctor: {
    id: string;
    user: { name: string };
  } | null;
  testCount: number;
  tests: string[];
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  status: string;
  createdAt: Date | string;
};

interface TestOrdersTableProps {
  initialData: PaginatedData<GroupedTestOrder>;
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
  const [viewDetailsModalOpen, setViewDetailsModalOpen] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [selectedBillId, setSelectedBillId] = useState<string>("");
  const [selectedBillIdForInvoice, setSelectedBillIdForInvoice] =
    useState<string>("");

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

  const columns: ColumnDef<GroupedTestOrder>[] = [
    {
      accessorKey: "billNumber",
      header: "Order #",
    },
    {
      accessorKey: "patient.name",
      header: "Patient",
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p className="font-medium">{row.original.patient.name}</p>
          <p className="text-sm text-muted-foreground">
            {row.original.patient.patientId}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "prescriptionId",
      header: "Prescription",
    },
    {
      accessorKey: "testCount",
      header: "Tests",
      cell: ({ row }) => (
        <Badge variant="secondary">{row.original.testCount}</Badge>
      ),
    },
    {
      accessorKey: "doctor.user.name",
      header: "Doctor",
      cell: ({ row }) => (
        <p className="text-sm">{row.original.doctor?.user.name || "—"}</p>
      ),
    },
    {
      accessorKey: "totalAmount",
      header: "Amount",
      cell: ({ row }) => (
        <div className="space-y-0.5 text-sm">
          <p className="font-medium">৳{row.original.totalAmount.toFixed(2)}</p>
          {row.original.dueAmount > 0 && (
            <p className="text-sm text-destructive-foreground">
              Due: ৳{row.original.dueAmount.toFixed(2)}
            </p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={statusVariants[row.original.status] || "secondary"}>
          {row.original.status}
        </Badge>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Date",
      cell: ({ row }) => (
        <p className="text-sm">{formatDate(row.original.createdAt)}</p>
      ),
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const order = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="size-8 p-0">
                <span className="sr-only">Open menu</span>
                <LuEllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setSelectedBillId(order.id);
                  setViewDetailsModalOpen(true);
                }}
              >
                <LuEye />
                View
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSelectedBillIdForInvoice(order.id);
                  setInvoiceModalOpen(true);
                }}
              >
                <LuFileText />
                Invoice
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
      />

      {/* View Test Order Details Modal */}
      <ViewTestOrderDetailsModal
        billId={selectedBillId}
        open={viewDetailsModalOpen}
        onOpenChange={setViewDetailsModalOpen}
      />

      {/* Invoice Modal */}
      <PatientInvoiceModal
        billId={selectedBillIdForInvoice}
        paymentMethods={paymentMethods}
        open={invoiceModalOpen}
        onOpenChange={setInvoiceModalOpen}
      />
    </>
  );
}
