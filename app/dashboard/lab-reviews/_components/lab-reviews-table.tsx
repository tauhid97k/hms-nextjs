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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import type { Lab, PaginatedData } from "@/lib/dataTypes";
import { formatDateTime } from "@/lib/date-format";
import { ColumnDef } from "@tanstack/react-table";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  LuCheck,
  LuEllipsisVertical,
  LuEye,
  LuX,
} from "react-icons/lu";
import { useDebounceCallback } from "usehooks-ts";
import { ReviewResultModal } from "./review-result-modal";
import { ViewResultModal } from "./view-result-modal";

// Test result type from getForReview endpoint
type TestResult = {
  id: string;
  status: string;
  createdAt: Date | string;
  template: {
    id: string;
    name: string;
  };
  testOrder: {
    id: string;
    testType: {
      id: string;
      name: string;
      code: string;
      lab?: { id: string; name: string } | null;
    };
    appointment: {
      patient: {
        id: string;
        patientId: string;
        name: string;
      };
    } | null;
    prescription: {
      id: string;
      prescriptionId: string | null;
    } | null;
  };
  initiatedByUser: {
    id: string;
    name: string;
  };
};

interface LabReviewsTableProps {
  initialData: PaginatedData<TestResult>;
  labs: Lab[];
}

export function LabReviewsTable({ initialData, labs }: LabReviewsTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || "",
  );
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedResult, setSelectedResult] = useState<TestResult | null>(null);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject">("approve");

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

  const columns: ColumnDef<TestResult>[] = [
    {
      accessorKey: "testOrder.testType.name",
      header: "Test",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.testOrder.testType.name}</p>
          <p className="text-sm text-muted-foreground">
            {row.original.testOrder.testType.lab?.name || "No Lab"}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "testOrder.appointment.patient.name",
      header: "Patient",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">
            {row.original.testOrder.appointment?.patient.name || "—"}
          </p>
          <p className="text-sm text-muted-foreground">
            {row.original.testOrder.appointment?.patient.patientId || ""}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "template.name",
      header: "Template",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.template.name}</span>
      ),
    },
    {
      accessorKey: "initiatedByUser.name",
      header: "Submitted By",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.initiatedByUser.name}</span>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Submitted",
      cell: ({ row }) => (
        <p className="text-sm">{formatDateTime(row.original.createdAt)}</p>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status;
        const statusConfig: Record<string, { label: string; variant: "warning" | "success" | "destructive" | "default" }> = {
          IN_REVIEW: { label: "In Review", variant: "warning" },
          APPROVED: { label: "Approved", variant: "success" },
          REJECTED: { label: "Rejected", variant: "destructive" },
          RELEASED: { label: "Released", variant: "success" },
          DELIVERED: { label: "Delivered", variant: "default" },
        };
        const config = statusConfig[status] || { label: status, variant: "default" };
        return <Badge variant={config.variant}>{config.label}</Badge>;
      },
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const result = row.original;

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
              <DropdownMenuItem
                onClick={() => {
                  setSelectedResult(result);
                  setViewModalOpen(true);
                }}
              >
                <LuEye className="h-4 w-4" />
                View Results
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setSelectedResult(result);
                  setReviewAction("approve");
                  setReviewModalOpen(true);
                }}
                className="text-success"
              >
                <LuCheck className="h-4 w-4" />
                Approve
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setSelectedResult(result);
                  setReviewAction("reject");
                  setReviewModalOpen(true);
                }}
                variant="destructive"
              >
                <LuX className="icon" />
                Reject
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
        <div>
          <h1 className="text-2xl font-medium">Lab Reviews</h1>
          <p className="text-sm text-muted-foreground">
            Review and approve test results submitted by lab technicians
          </p>
        </div>
        <Badge variant="warning" className="text-lg">
          {initialData.meta.total} Pending
        </Badge>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <Input
            type="search"
            placeholder="Search by patient, test..."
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
        </div>
        <DataTable columns={columns} data={initialData.data} />
        <Pagination
          meta={initialData.meta}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      </div>

      {/* Review Result Modal */}
      <ReviewResultModal
        result={selectedResult}
        open={reviewModalOpen}
        onOpenChange={setReviewModalOpen}
        initialAction={reviewAction}
      />

      {/* View Result Modal */}
      <ViewResultModal
        resultId={selectedResult?.id || null}
        open={viewModalOpen}
        onOpenChange={setViewModalOpen}
      />
    </>
  );
}
