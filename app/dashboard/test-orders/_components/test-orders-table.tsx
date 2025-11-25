"use client";

import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import type { PaginatedData } from "@/lib/dataTypes";
import { formatDate, formatDateTime } from "@/lib/date-format";
import { ColumnDef } from "@tanstack/react-table";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useDebounceCallback } from "usehooks-ts";

type TestOrderWithDetails = {
  id: string;
  status: string;
  priority: string;
  createdAt: Date | string;
  testType: {
    id: string;
    name: string;
    price: number;
    lab: { id: string; name: string } | null;
  };
  appointment: {
    id: string;
    patient: {
      id: string;
      patientId: string;
      name: string;
    };
    doctor: {
      id: string;
      user: { name: string };
    };
  };
  prescription: {
    id: string;
    prescriptionId: string | null;
  } | null;
  result: { id: string; status: string } | null;
};

interface TestOrdersTableProps {
  initialData: PaginatedData<TestOrderWithDetails>;
}

const statusVariants: Record<
  string,
  "default" | "secondary" | "success" | "warning" | "destructive"
> = {
  ORDERED: "secondary",
  BILLED: "default",
  IN_PROGRESS: "warning",
  COMPLETED: "success",
  REVIEWED: "success",
  RELEASED: "success",
  DELIVERED: "success",
  CANCELLED: "destructive",
};

export function TestOrdersTable({ initialData }: TestOrdersTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || "",
  );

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

  const columns: ColumnDef<TestOrderWithDetails>[] = [
    {
      accessorKey: "appointment.patient.name",
      header: "Patient",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.appointment.patient.name}</p>
          <p className="text-xs text-muted-foreground">
            {row.original.appointment.patient.patientId}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "testType.name",
      header: "Test",
      cell: ({ row }) => (
        <p className="font-medium">{row.original.testType.name}</p>
      ),
    },
    {
      accessorKey: "testType.lab.name",
      header: "Lab",
      cell: ({ row }) => (
        <p className="text-sm">{row.original.testType.lab?.name || "—"}</p>
      ),
    },
    {
      accessorKey: "prescription.prescriptionId",
      header: "Prescription",
      cell: ({ row }) => (
        <p className="font-mono text-sm">
          {row.original.prescription?.prescriptionId || "—"}
        </p>
      ),
    },
    {
      accessorKey: "appointment.doctor.user.name",
      header: "Doctor",
      cell: ({ row }) => (
        <p className="text-sm">{row.original.appointment.doctor.user.name}</p>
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
      accessorKey: "priority",
      header: "Priority",
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.priority === "urgent" ? "destructive" : "outline"
          }
        >
          {row.original.priority}
        </Badge>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Date & Time",
      cell: ({ row }) => (
        <div className="text-sm">
          <p>{formatDate(row.original.createdAt)}</p>
          <p className="text-xs text-muted-foreground">
            {formatDateTime(row.original.createdAt)?.split(" - ")[1]}
          </p>
        </div>
      ),
    },
  ];

  return (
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
  );
}
