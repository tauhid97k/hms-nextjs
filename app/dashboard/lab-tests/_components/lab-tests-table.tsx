"use client";

import {
  AdvancedSelect,
  AdvancedSelectOption,
} from "@/components/ui/advanced-select";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Lab, PaginatedData } from "@/lib/dataTypes";
import { formatDate } from "@/lib/date-format";
import { ColumnDef } from "@tanstack/react-table";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  LuEllipsisVertical,
  LuEye,
  LuFileText,
  LuPencil,
  LuRefreshCw,
} from "react-icons/lu";
import { useDebounceCallback } from "usehooks-ts";
import { UpdateStatusModal } from "./update-status-modal";
import { ViewResultsModal } from "./view-results-modal";

// Test order type from getAll endpoint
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
  appointment: {
    patient: {
      id: string;
      patientId: string;
      name: string;
    };
    doctor: {
      user: { name: string };
    } | null;
  } | null;
  prescription: {
    id: string;
    prescriptionId: string | null;
  } | null;
  result: unknown | null;
};

interface LabTestsTableProps {
  initialData: PaginatedData<TestOrder>;
  labs: Lab[];
}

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

const statusOptions = [
  { value: "all", label: "All Status" },
  { value: "ORDERED", label: "Ordered" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "IN_REVIEW", label: "In Review" },
  { value: "NEEDS_REVISION", label: "Needs Revision" },
  { value: "COMPLETED", label: "Completed" },
  { value: "RELEASED", label: "Released" },
  { value: "DELIVERED", label: "Delivered" },
];

export function LabTestsTable({ initialData, labs }: LabTestsTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || "",
  );
  const [statusFilter, setStatusFilter] = useState(
    searchParams.get("status") || "all",
  );
  const [updateStatusModalOpen, setUpdateStatusModalOpen] = useState(false);
  const [viewResultsModalOpen, setViewResultsModalOpen] = useState(false);
  const [selectedTestOrder, setSelectedTestOrder] = useState<TestOrder | null>(
    null,
  );
  const [selectedTestOrderId, setSelectedTestOrderId] = useState<string | null>(
    null,
  );

  const params = new URLSearchParams(searchParams.toString());

  // Convert labs to options for AdvancedSelect
  const labOptions: AdvancedSelectOption[] = labs.map((lab) => ({
    value: lab.id,
    label: `${lab.name} (${lab.code})`,
  }));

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

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value);
    if (value === "all") {
      params.delete("status");
    } else {
      params.set("status", value);
    }
    params.set("page", "1");
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleLabFilterChange = (value: string) => {
    if (value && value !== "all") {
      params.set("labId", value);
    } else {
      params.delete("labId");
    }
    params.set("page", "1");
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handlePageChange = (page: string) => {
    params.set("page", page);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleLimitChange = (limit: string) => {
    params.set("limit", limit);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const columns: ColumnDef<TestOrder>[] = [
    {
      accessorKey: "testType.name",
      header: "Test",
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p className="font-medium">{row.original.testType.name}</p>
          {row.original.testType.lab && (
            <p className="text-xs text-muted-foreground">
              {row.original.testType.lab.name}
            </p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "appointment.patient.name",
      header: "Patient",
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p className="font-medium">
            {row.original.appointment?.patient.name || "—"}
          </p>
          <p className="text-sm text-muted-foreground">
            {row.original.appointment?.patient.patientId || ""}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "prescription.prescriptionId",
      header: "Prescription",
      cell: ({ row }) => (
        <span className="font-mono text-sm">
          {row.original.prescription?.prescriptionId || "—"}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={statusVariants[row.original.status] || "secondary"}>
          {statusLabels[row.original.status] || row.original.status}
        </Badge>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Ordered",
      cell: ({ row }) => (
        <p className="text-sm">{formatDate(row.original.createdAt)}</p>
      ),
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const testOrder = row.original;
        const hasResult = !!testOrder.result;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="size-8 p-0"
                suppressHydrationWarning
              >
                <span className="sr-only">Open menu</span>
                <LuEllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {/* Update Status - only for non-completed statuses */}
              {testOrder.status !== "COMPLETED" &&
                testOrder.status !== "RELEASED" &&
                testOrder.status !== "DELIVERED" &&
                testOrder.status !== "CANCELLED" && (
                  <DropdownMenuItem
                    onClick={() => {
                      setSelectedTestOrder(testOrder);
                      setUpdateStatusModalOpen(true);
                    }}
                  >
                    <LuRefreshCw className="icon" />
                    Update Status
                  </DropdownMenuItem>
                )}
              {/* Enter Results - only for IN_PROGRESS tests without results */}
              {testOrder.status === "IN_PROGRESS" && !hasResult && (
                <DropdownMenuItem
                  onClick={() => {
                    router.push(`/dashboard/lab-tests/${testOrder.id}/enter-results`);
                  }}
                >
                  <LuPencil className="icon" />
                  Enter Results
                </DropdownMenuItem>
              )}
              {/* Edit Results - for NEEDS_REVISION tests */}
              {testOrder.status === "NEEDS_REVISION" && hasResult && (
                <DropdownMenuItem
                  onClick={() => {
                    router.push(`/dashboard/lab-tests/${testOrder.id}/enter-results`);
                  }}
                >
                  <LuPencil className="icon" />
                  Edit Results
                </DropdownMenuItem>
              )}
              {/* View Results - for tests with results */}
              {hasResult && (
                <DropdownMenuItem
                  onClick={() => {
                    setSelectedTestOrderId(testOrder.id);
                    setViewResultsModalOpen(true);
                  }}
                >
                  <LuEye className="icon" />
                  View Results
                </DropdownMenuItem>
              )}
              {/* Generate Report - only for completed tests */}
              {(testOrder.status === "COMPLETED" ||
                testOrder.status === "RELEASED" ||
                testOrder.status === "DELIVERED") &&
                hasResult && (
                  <DropdownMenuItem
                    onClick={() => {
                      router.push(`/dashboard/lab-tests/${testOrder.id}/report`);
                    }}
                  >
                    <LuFileText className="icon" />
                    Generate Report
                  </DropdownMenuItem>
                )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium">Lab Tests</h1>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <Input
            type="search"
            placeholder="Search by patient, test, prescription..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="max-w-xs"
          />
          <AdvancedSelect
            value={searchParams.get("labId") || "all"}
            onChange={handleLabFilterChange}
            options={[{ value: "all", label: "All Labs" }, ...labOptions]}
            placeholder="Filter by lab"
            className="w-[200px]"
          />
          <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DataTable columns={columns} data={initialData.data} />
        <Pagination
          meta={initialData.meta}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      </div>

      {/* Update Status Modal */}
      <UpdateStatusModal
        testOrder={selectedTestOrder}
        open={updateStatusModalOpen}
        onOpenChange={setUpdateStatusModalOpen}
      />

      {/* View Results Modal */}
      <ViewResultsModal
        testOrderId={selectedTestOrderId}
        open={viewResultsModalOpen}
        onOpenChange={setViewResultsModalOpen}
      />
    </>
  );
}
