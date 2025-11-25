"use client";

import {
  AdvancedSelect,
  AdvancedSelectOption,
} from "@/components/ui/advanced-select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import type { Employee, PaginatedData, Prescription } from "@/lib/dataTypes";
import { formatDate } from "@/lib/date-format";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import type { ColumnDef } from "@tanstack/react-table";
import { CircleAlert } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LuEllipsisVertical, LuEye, LuPencil, LuTrash2 } from "react-icons/lu";
import { toast } from "sonner";
import { useDebounceCallback } from "usehooks-ts";

const safeClient = createSafeClient(client);

type PrescriptionWithDetails = Prescription & {
  items: Array<{
    id: string;
    medicine: { id: string; name: string; strength?: string | null };
    instruction?: { id: string; name: string } | null;
    duration: string | null;
    notes: string | null;
    isOptional: boolean;
  }>;
  tests: Array<{
    id: string;
    testType: { id: string; name: string; price: number };
    notes: string | null;
    isOptional: boolean;
    status: string;
  }>;
  doctor: {
    id: string;
    user: { id: string; name: string };
    department?: { id: string; name: string } | null;
  };
  appointment: {
    id: string;
    appointmentDate: Date | string;
    serialNumber: number;
    patient: {
      id: string;
      patientId: string;
      name: string;
      age: number;
      phone: string;
    };
  };
};

type PrescriptionsTableProps = {
  prescriptions: PaginatedData<PrescriptionWithDetails>;
  doctors: Employee[];
};

export default function PrescriptionsTable({
  prescriptions: initialPrescriptions,
  doctors,
}: PrescriptionsTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams);
  const [deletingPrescription, setDeletingPrescription] =
    useState<PrescriptionWithDetails | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || "",
  );
  const [doctorFilter, setDoctorFilter] = useState(
    searchParams.get("doctorId") || "all",
  );
  const [viewPrescription, setViewPrescription] =
    useState<PrescriptionWithDetails | null>(null);

  // Debounced search handler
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

  // Handle doctor filter change
  const handleDoctorChange = (value: string) => {
    setDoctorFilter(value);
    if (value === "all") {
      params.delete("doctorId");
    } else {
      params.set("doctorId", value);
    }
    params.set("page", "1");
    router.push(`?${params.toString()}`, { scroll: false });
  };

  // Handle Page Change
  const handlePageChange = (page: string) => {
    params.set("page", page);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  // Handle Limit Change
  const handleLimitChange = (limit: string) => {
    params.set("limit", limit);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleDelete = async () => {
    if (!deletingPrescription) return;

    setIsDeleting(true);
    const { error } = await safeClient.prescriptions.delete(
      deletingPrescription.id,
    );

    if (error) {
      toast.error(error.message || "Failed to delete prescription");
    } else {
      toast.success("Prescription deleted successfully");
      router.refresh();
    }
    setIsDeleting(false);
    setDeletingPrescription(null);
  };

  const columns: ColumnDef<PrescriptionWithDetails>[] = [
    {
      accessorKey: "prescriptionId",
      header: "Prescription ID",
    },
    {
      accessorKey: "appointment.patient.patientId",
      header: "Patient ID",
      cell: ({ row }) => (
        <span className="font-medium">
          {row.original.appointment.patient.patientId}
        </span>
      ),
    },
    {
      accessorKey: "appointment.patient.name",
      header: "Patient Name",
      cell: ({ row }) => row.original.appointment.patient.name,
    },
    {
      accessorKey: "doctor.user.name",
      header: "Doctor",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.doctor.user.name}</p>
          {row.original.doctor.department && (
            <p className="text-xs text-muted-foreground">
              {row.original.doctor.department.name}
            </p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "items",
      header: "Medicines",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.items.length} medicine(s)
        </span>
      ),
    },
    {
      accessorKey: "tests",
      header: "Tests",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.tests.length} test(s)
        </span>
      ),
    },
    {
      accessorKey: "needsHospitalization",
      header: "Hospitalization",
      cell: ({ row }) =>
        row.original.needsHospitalization ? (
          <Badge variant="warning">Yes</Badge>
        ) : (
          <Badge variant="secondary">No</Badge>
        ),
    },
    {
      accessorKey: "createdAt",
      header: "Date",
      cell: ({ row }) => formatDate(row.original.createdAt),
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const prescription = row.original;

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
                onClick={() => setViewPrescription(prescription)}
              >
                <LuEye />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  router.push(
                    `/dashboard/prescriptions/${prescription.id}/edit`,
                  )
                }
              >
                <LuPencil />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setDeletingPrescription(prescription)}
              >
                <LuTrash2 />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-medium">Prescriptions</h1>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <div className="flex flex-wrap items-center gap-4 pb-6">
          <Input
            type="search"
            placeholder="Search by patient or doctor name..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="max-w-xs"
          />
          <AdvancedSelect
            value={doctorFilter}
            onChange={handleDoctorChange}
            placeholder="Doctor"
            className="w-[220px]"
            options={
              [
                { value: "all", label: "All Doctors" },
                ...doctors.map((doctor) => ({
                  value: doctor.id,
                  label: doctor.user?.name || "Unknown",
                })),
              ] as AdvancedSelectOption[]
            }
          />
        </div>
        <DataTable columns={columns} data={initialPrescriptions.data} />
        <Pagination
          meta={initialPrescriptions.meta}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      </div>

      {/* View Prescription Modal */}
      <Dialog
        open={!!viewPrescription}
        onOpenChange={() => setViewPrescription(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Prescription Details</DialogTitle>
            <DialogDescription>
              View complete prescription information
            </DialogDescription>
          </DialogHeader>

          {viewPrescription && (
            <div className="space-y-6">
              {/* Prescription ID Banner */}
              {viewPrescription.prescriptionId && (
                <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-4 py-3">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Prescription ID
                    </p>
                    <p>{viewPrescription.prescriptionId}</p>
                  </div>
                  <Badge variant="outline">
                    {formatDate(viewPrescription.createdAt)}
                  </Badge>
                </div>
              )}

              {/* Hospitalization Alert */}
              {viewPrescription.needsHospitalization && (
                <div className="rounded-lg border border-amber-400 bg-amber-50 p-4 dark:border-amber-600 dark:bg-zinc-950">
                  <div className="flex flex-col gap-2">
                    <p className="flex items-center gap-2 font-medium text-amber-500">
                      <CircleAlert />
                      <span>Hospitalization Recommended</span>
                    </p>
                    {viewPrescription.hospitalizationNotes && (
                      <p className="text-muted-foreground">
                        {viewPrescription.hospitalizationNotes}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Header Info */}
              <div className="grid gap-4 rounded-lg border bg-muted/30 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Patient</p>
                  <p className="font-medium">
                    {viewPrescription.appointment.patient.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    ID: {viewPrescription.appointment.patient.patientId} • Age:{" "}
                    {viewPrescription.appointment.patient.age}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Doctor</p>
                  <p className="font-medium">
                    {viewPrescription.doctor.user.name}
                  </p>
                  {viewPrescription.doctor.department && (
                    <p className="text-sm text-muted-foreground">
                      {viewPrescription.doctor.department.name}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">
                    {formatDate(viewPrescription.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Serial Number</p>
                  <p className="font-medium">
                    #{viewPrescription.appointment.serialNumber}
                  </p>
                </div>
              </div>

              {/* Medicines */}
              {viewPrescription.items.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-medium">Medicines</h3>
                  <div className="space-y-2">
                    {viewPrescription.items.map((item, index) => (
                      <div
                        key={item.id}
                        className="rounded-lg border bg-muted/30 p-3"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium">
                                {index + 1}. {item.medicine?.name || "Unknown"}
                                {item.medicine?.strength &&
                                  ` (${item.medicine.strength})`}
                              </p>
                              {item.isOptional && (
                                <Badge variant="outline" className="text-xs">
                                  Optional
                                </Badge>
                              )}
                            </div>
                            {item.instruction && (
                              <p className="text-sm text-muted-foreground">
                                {item.instruction.name}
                              </p>
                            )}
                            {item.duration && (
                              <p className="text-sm text-muted-foreground">
                                Duration: {item.duration}
                              </p>
                            )}
                            {item.notes && (
                              <p className="text-sm text-muted-foreground">
                                Note: {item.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tests */}
              {viewPrescription.tests.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-medium">Tests</h3>
                  <div className="space-y-2">
                    {viewPrescription.tests.map((test, index) => (
                      <div
                        key={test.id}
                        className="rounded-lg border bg-muted/30 p-3"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium">
                                {index + 1}. {test.testType?.name || "Unknown"}
                              </p>
                              {test.isOptional && (
                                <Badge variant="outline" className="text-xs">
                                  Optional
                                </Badge>
                              )}
                              <Badge
                                variant={
                                  test.status === "PENDING"
                                    ? "secondary"
                                    : test.status === "ORDERED"
                                      ? "success"
                                      : "destructive"
                                }
                                className="text-xs"
                              >
                                {test.status}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Price: ৳{test.testType?.price || 0}
                            </p>
                            {test.notes && (
                              <p className="text-sm text-muted-foreground">
                                Note: {test.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* General Notes */}
              {viewPrescription.notes && (
                <div className="space-y-2">
                  <h3 className="font-medium">General Notes & Advice</h3>
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-sm whitespace-pre-wrap">
                      {viewPrescription.notes}
                    </p>
                  </div>
                </div>
              )}

              {/* Follow-up Date */}
              {viewPrescription.followUpDate && (
                <div className="space-y-2">
                  <h3 className="font-medium">Follow-up Date</h3>
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-sm">
                      {formatDate(viewPrescription.followUpDate)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog
        open={!!deletingPrescription}
        onOpenChange={(open) => !open && setDeletingPrescription(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the prescription for patient &quot;
              {deletingPrescription?.appointment.patient.name}&quot;. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              isLoading={isDeleting}
              className={buttonVariants({ variant: "destructive" })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
