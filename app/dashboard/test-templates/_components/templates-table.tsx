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
import type { PaginatedData, TestType } from "@/lib/dataTypes";
import { formatDateTime } from "@/lib/date-format";
import { ColumnDef } from "@tanstack/react-table";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LuEllipsisVertical, LuEye, LuPlus } from "react-icons/lu";
import { useDebounceCallback } from "usehooks-ts";
import { CreateTemplateModal } from "./create-template-modal";
import { ViewTemplatesModal } from "./view-templates-modal";

// Type for the grouped data from API
type TestTypeWithTemplates = {
  id: string;
  name: string;
  code: string;
  labId: string | null;
  lab: { id: string; name: string } | null;
  templateCount: number;
  activeCount: number;
  defaultTemplate: string | null;
  templates: Array<{
    id: string;
    name: string;
    isDefault: boolean;
    isActive: boolean;
    updatedAt: string | Date;
  }>;
};

export const TemplatesTable = ({
  data,
  testTypes,
}: {
  data: PaginatedData<TestTypeWithTemplates>;
  testTypes: TestType[];
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams);

  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || "",
  );
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedTestType, setSelectedTestType] =
    useState<TestTypeWithTemplates | null>(null);

  // Debounced search handler
  const handleSearchDebounced = useDebounceCallback((value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set("search", value);
    } else {
      params.delete("search");
    }
    params.set("page", "1");
    router.push(`?${params}`, { scroll: false });
  }, 500);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    handleSearchDebounced(value);
  };

  // Handle Page Change
  const handlePageChange = (page: string) => {
    params.set("page", page);
    router.push(`?${params}`, { scroll: false });
  };

  // Handle Limit Change
  const handleLimitChange = (limit: string) => {
    params.set("limit", limit);
    router.push(`?${params}`, { scroll: false });
  };

  // Open View Modal
  const openViewModal = (testType: TestTypeWithTemplates) => {
    setSelectedTestType(testType);
    setViewModalOpen(true);
  };

  // Table Columns
  const columns: ColumnDef<TestTypeWithTemplates>[] = [
    {
      header: "Test Type",
      accessorKey: "name",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.name}</div>
          <div className="text-muted-foreground">{row.original.code}</div>
        </div>
      ),
    },
    {
      header: "Lab",
      accessorKey: "lab",
      cell: ({ row }) => (
        <div className="text-sm">
          {row.original.lab?.name || (
            <span className="text-muted-foreground">—</span>
          )}
        </div>
      ),
    },
    {
      header: "Templates",
      accessorKey: "templateCount",
      cell: ({ row }) => {
        const total = row.original.templateCount;
        const active = row.original.activeCount;
        return (
          <div className="flex items-center gap-2">
            <Badge variant="secondary">
              {total} {total === 1 ? "template" : "templates"}
            </Badge>
            {total > 0 && active < total && (
              <span className="text-xs text-muted-foreground">
                ({active} active)
              </span>
            )}
          </div>
        );
      },
    },
    {
      header: "Default Template",
      accessorKey: "defaultTemplate",
      cell: ({ row }) =>
        row.original.defaultTemplate ? (
          row.original.defaultTemplate
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      header: "Last Updated",
      accessorKey: "templates",
      cell: ({ row }) => {
        const templates = row.original.templates;
        if (templates.length === 0) {
          return <span className="text-muted-foreground">—</span>;
        }
        // Get the most recently updated template
        const latest = templates.reduce((a, b) =>
          new Date(a.updatedAt) > new Date(b.updatedAt) ? a : b,
        );
        return (
          <div className="text-sm text-muted-foreground">
            {formatDateTime(latest.updatedAt)}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon">
              <LuEllipsisVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => openViewModal(row.original)}>
              <LuEye />
              <span>View Templates</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setSelectedTestType(row.original);
                setCreateModalOpen(true);
              }}
            >
              <LuPlus />
              <span>Add Template</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-medium">Test Templates</h1>
        <Button onClick={() => setCreateModalOpen(true)}>
          Create Template
        </Button>
      </div>

      {/* Card with filters, table, pagination */}
      <div className="rounded-xl border bg-card p-6">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <Input
            type="search"
            placeholder="Search test types..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="max-w-xs"
          />
        </div>
        <DataTable columns={columns} data={data.data} />
        <Pagination
          meta={data.meta}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      </div>

      {/* View Templates Modal */}
      <ViewTemplatesModal
        open={viewModalOpen}
        onOpenChange={setViewModalOpen}
        testType={selectedTestType}
        onCreateNew={() => {
          setViewModalOpen(false);
          setCreateModalOpen(true);
        }}
      />

      {/* Create Template Modal */}
      <CreateTemplateModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        testTypes={testTypes}
        preselectedTestTypeId={selectedTestType?.id}
      />
    </>
  );
};
