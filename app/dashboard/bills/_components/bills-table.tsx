"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { PrintButton } from "@/components/ui/print-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InvoicePrint, type InvoiceData } from "@/components/print/invoice-print";
import type { Bill, PaginatedData } from "@/lib/dataTypes";
import { formatDateTime } from "@/lib/date-format";
import { ColumnDef } from "@tanstack/react-table";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { LuEllipsisVertical, LuEye, LuPrinter } from "react-icons/lu";
import { useDebounceCallback } from "usehooks-ts";

type BillsTableProps = {
  initialData: PaginatedData<Bill>;
};

const statusConfig = {
  PENDING: { label: "Pending", variant: "warning" as const },
  PARTIAL: { label: "Partial", variant: "secondary" as const },
  PAID: { label: "Paid", variant: "success" as const },
  REFUNDED: { label: "Refunded", variant: "secondary" as const },
  CANCELLED: { label: "Cancelled", variant: "destructive" as const },
};

const capitalizeFirst = (str: string) => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export function BillsTable({ initialData }: BillsTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [openBillDialog, setOpenBillDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || "",
  );
  const printRef = useRef<HTMLDivElement>(null);

  const handleSearchDebounced = useDebounceCallback((value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set("search", value);
    } else {
      params.delete("search");
    }
    params.set("page", "1");
    router.push(`?${params.toString()}`, { scroll: false });
  }, 500);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    handleSearchDebounced(value);
  };

  const handleViewBill = (bill: Bill) => {
    setSelectedBill(bill);
    setOpenBillDialog(true);
  };

  // Convert Bill to InvoiceData for printing
  const getInvoiceData = (bill: Bill): InvoiceData => ({
    billNumber: bill.billNumber,
    billingDate: bill.billingDate,
    status: bill.status,
    totalAmount: bill.totalAmount,
    paidAmount: bill.paidAmount,
    dueAmount: bill.dueAmount,
    discount: bill.discount,
    billItems: bill.billItems || [],
    payments: bill.payments,
    billableType: bill.billableType,
  });

  const handleStatusChange = (value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value === "all") {
      params.delete("status");
    } else {
      params.set("status", value);
    }
    params.set("page", "1");
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handlePageChange = (page: string) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", page);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleLimitChange = (limit: string) => {
    const params = new URLSearchParams(searchParams);
    params.set("limit", limit);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const columns: ColumnDef<Bill>[] = [
    {
      accessorKey: "billNumber",
      header: "Bill Number",
      cell: ({ row }) => (
        <div className="font-mono font-semibold">{row.original.billNumber}</div>
      ),
    },
    {
      accessorKey: "billableType",
      header: "Type",
      cell: ({ row }) => (
        <Badge variant="default">
          {capitalizeFirst(row.original.billableType)}
        </Badge>
      ),
    },
    {
      accessorKey: "billItems",
      header: "Billed Items",
      cell: ({ row }) => {
        const itemCount = row.original.billItems?.length || 0;
        return (
          <div className="text-center">
            {itemCount > 0 ? (
              <Badge variant="secondary">{itemCount}</Badge>
            ) : (
              <span className="text-muted-foreground">0</span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "totalAmount",
      header: "Total Amount",
      cell: ({ row }) => (
        <div className="font-medium">
          ${row.original.totalAmount.toFixed(2)}
        </div>
      ),
    },
    {
      accessorKey: "paidAmount",
      header: "Paid",
      cell: ({ row }) => (
        <div className="text-sm">${row.original.paidAmount.toFixed(2)}</div>
      ),
    },
    {
      accessorKey: "dueAmount",
      header: "Due",
      cell: ({ row }) => (
        <div className="text-sm font-medium text-destructive-foreground">
          ${row.original.dueAmount.toFixed(2)}
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const config = statusConfig[row.original.status];
        return <Badge variant={config.variant}>{config.label}</Badge>;
      },
    },
    {
      accessorKey: "billingDate",
      header: "Bill Date",
      cell: ({ row }) => (
        <div className="text-sm text-muted-foreground">
          {formatDateTime(row.original.billingDate)}
        </div>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const bill = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <LuEllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleViewBill(bill)}>
                <LuEye className="icon" />
                View & Print
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-medium">Bills & Invoices</h1>
        <p className="text-sm text-muted-foreground">
          Manage patient bills, payments, and transactions
        </p>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <div className="mb-6 flex items-center gap-4">
          <Input
            type="search"
            placeholder="Search by bill number..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="max-w-xs"
          />
          <Select
            value={searchParams.get("status") || "all"}
            onValueChange={handleStatusChange}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="DUE">Due</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="PARTIAL">Partial</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
              <SelectItem value="REFUNDED">Refunded</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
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

      {/* Bill Details Dialog */}
      <Dialog open={openBillDialog} onOpenChange={setOpenBillDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Bill Details</DialogTitle>
          </DialogHeader>
          {selectedBill && (
            <div className="space-y-6">
              {/* Bill Header Info */}
              <div className="grid grid-cols-2 gap-4 rounded-lg border bg-muted/50 p-4">
                <div>
                  <p className="text-sm text-muted-foreground">Bill Number</p>
                  <p className="font-mono font-semibold">
                    {selectedBill.billNumber}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge variant={statusConfig[selectedBill.status].variant}>
                    {statusConfig[selectedBill.status].label}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Type</p>
                  <p className="font-medium">
                    {capitalizeFirst(selectedBill.billableType)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Bill Date</p>
                  <p className="text-sm">
                    {formatDateTime(selectedBill.billingDate)}
                  </p>
                </div>
              </div>

              {/* Bill Details */}
              <div className="overflow-hidden rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="bg-muted">
                    <tr>
                      <th className="p-3 text-left">Item</th>
                      <th className="p-3 text-right">Qty</th>
                      <th className="p-3 text-right">Price</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedBill.billItems &&
                    selectedBill.billItems.length > 0 ? (
                      selectedBill.billItems.map((item) => (
                        <tr key={item.id} className="border-t">
                          <td className="p-3">{item.itemName}</td>
                          <td className="p-3 text-right">{item.quantity}</td>
                          <td className="p-3 text-right">
                            ${item.unitPrice.toFixed(2)}
                          </td>
                          <td className="p-3 text-right">
                            ${item.total.toFixed(2)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={4}
                          className="p-3 text-center text-muted-foreground"
                        >
                          No items found
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="border-t bg-muted/50">
                    {selectedBill.discount > 0 && (
                      <tr>
                        <td colSpan={3} className="p-3 text-right">
                          Subtotal
                        </td>
                        <td className="p-3 text-right">
                          $
                          {(
                            selectedBill.totalAmount + selectedBill.discount
                          ).toFixed(2)}
                        </td>
                      </tr>
                    )}
                    {selectedBill.discount > 0 && (
                      <tr className="border-t">
                        <td colSpan={3} className="p-3 text-right">
                          Discount
                        </td>
                        <td className="p-3 text-right text-destructive-foreground">
                          -${selectedBill.discount.toFixed(2)}
                        </td>
                      </tr>
                    )}
                    <tr className={selectedBill.discount > 0 ? "border-t" : ""}>
                      <td colSpan={3} className="p-3 text-right font-semibold">
                        Total
                      </td>
                      <td className="p-3 text-right font-semibold">
                        ${selectedBill.totalAmount.toFixed(2)}
                      </td>
                    </tr>
                    <tr className="border-t">
                      <td colSpan={3} className="p-3 text-right">
                        Paid
                      </td>
                      <td className="p-3 text-right text-green-600">
                        ${selectedBill.paidAmount.toFixed(2)}
                      </td>
                    </tr>
                    <tr className="border-t">
                      <td colSpan={3} className="p-3 text-right font-semibold">
                        Due
                      </td>
                      <td className="p-3 text-right font-semibold text-destructive-foreground">
                        ${selectedBill.dueAmount.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Paid Status Display */}
              {selectedBill.status === "PAID" && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="success" className="text-base">
                        PAID
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        Payment Completed
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-muted-foreground">
                        Total Paid
                      </div>
                      <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                        ${selectedBill.totalAmount.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenBillDialog(false)}>
              Close
            </Button>
            {selectedBill && (
              <PrintButton
                contentRef={printRef}
                documentTitle={`Invoice-${selectedBill.billNumber}`}
              >
                <LuPrinter className="icon" />
                Print Bill
              </PrintButton>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hidden print content */}
      {selectedBill && (
        <div className="hidden">
          <InvoicePrint ref={printRef} data={getInvoiceData(selectedBill)} />
        </div>
      )}
    </>
  );
}
