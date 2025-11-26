"use client";

import {
  AdvancedSelect,
  AdvancedSelectOption,
} from "@/components/ui/advanced-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel, FieldSet } from "@/components/ui/field";
import Spinner from "@/components/ui/spinner";
import { formatDate } from "@/lib/date-format";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useDebounceCallback } from "usehooks-ts";

const safeClient = createSafeClient(client);

type PrescriptionForSelect = {
  id: string;
  prescriptionId: string | null;
  patientId: string;
  patientName: string;
  patientPhone: string | null;
  date: Date | string;
  pendingTestsCount: number;
};

type PrescriptionTest = {
  id: string;
  testType: {
    id: string;
    name: string;
    price: number;
  };
  notes: string | null;
  isOptional: boolean;
  status: string;
};

type PrescriptionWithTests = {
  id: string;
  prescriptionId: string | null;
  createdAt: Date | string;
  needsHospitalization: boolean;
  hospitalizationNotes: string | null;
  tests: PrescriptionTest[];
  doctor: {
    user: { name: string };
    department: { name: string } | null;
  };
  appointment: {
    patient: {
      id: string;
      patientId: string;
      name: string;
      age: number;
    };
  };
};

type CreateTestOrderModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CreateTestOrderModal({
  open,
  onOpenChange,
}: CreateTestOrderModalProps) {
  const router = useRouter();
  const [options, setOptions] = useState<AdvancedSelectOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState<
    string | null
  >(null);
  const [prescription, setPrescription] =
    useState<PrescriptionWithTests | null>(null);
  const [isLoadingTests, setIsLoadingTests] = useState(false);
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Debounced search function
  const searchPrescriptions = useDebounceCallback(async (search: string) => {
    if (!search.trim()) {
      setOptions([]);
      return;
    }

    setIsSearching(true);

    const { data, error } = await safeClient.prescriptions.searchForSelect({
      search: search.trim(),
      limit: "100",
    });

    if (error) {
      console.error("Failed to search prescriptions:", error);
      setOptions([]);
    } else if (data) {
      const newOptions: AdvancedSelectOption[] = data.map(
        (p: PrescriptionForSelect) => ({
          value: p.id,
          label: `${p.prescriptionId || "No ID"} • ${p.patientName}`,
          customRender: (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1 text-sm">
              <span className="font-mono font-medium">
                {p.prescriptionId || "No ID"}
              </span>
              <span className="text-muted-foreground">•</span>
              <span>{p.patientName}</span>
              {p.patientPhone && (
                <>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-muted-foreground">
                    {p.patientPhone}
                  </span>
                </>
              )}
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">
                {formatDate(p.date)}
              </span>
            </div>
          ),
        }),
      );
      setOptions(newOptions);
    }

    setIsSearching(false);
  }, 300);

  // Fetch prescription details when selected
  const fetchPrescriptionDetails = useCallback(
    async (prescriptionId: string) => {
      setIsLoadingTests(true);
      setPrescription(null);
      setSelectedTestIds([]);

      const { data, error } =
        await safeClient.prescriptions.forTestOrder(prescriptionId);

      if (error) {
        toast.error(error.message || "Failed to load prescription");
      } else if (data) {
        setPrescription(data as unknown as PrescriptionWithTests);
        // Start with no tests selected
        setSelectedTestIds([]);
      }

      setIsLoadingTests(false);
    },
    [],
  );

  // Handle prescription selection
  const handlePrescriptionSelect = (value: string) => {
    if (value) {
      setSelectedPrescriptionId(value);
      fetchPrescriptionDetails(value);
    } else {
      setSelectedPrescriptionId(null);
      setPrescription(null);
      setSelectedTestIds([]);
    }
  };

  // Available tests
  const availableTests = prescription?.tests || [];

  // Handle checkbox change
  const handleTestChange = (testId: string, checked: boolean) => {
    if (checked) {
      setSelectedTestIds((prev) => [...prev, testId]);
    } else {
      setSelectedTestIds((prev) => prev.filter((id) => id !== testId));
    }
  };

  // Handle select all change
  const handleSelectAllChange = (checked: boolean) => {
    if (checked) {
      setSelectedTestIds(availableTests.map((t) => t.id));
    } else {
      setSelectedTestIds([]);
    }
  };

  // Check if all selected
  const isAllSelected =
    availableTests.length > 0 &&
    selectedTestIds.length === availableTests.length;

  // Calculate total
  const calculateTotal = () => {
    if (!prescription) return 0;
    return prescription.tests
      .filter((t) => selectedTestIds.includes(t.id))
      .reduce((sum, t) => sum + (t.testType.price || 0), 0);
  };

  // Handle submit
  const handleSubmit = async () => {
    if (!prescription || selectedTestIds.length === 0) return;

    setIsSubmitting(true);

    const { data, error } = await safeClient.testOrders.createFromPrescription({
      prescriptionId: prescription.id,
      testIds: selectedTestIds,
    });

    if (error) {
      toast.error(error.message || "Failed to create test orders");
    } else if (data) {
      toast.success(
        `Created ${data.orderedCount} test order(s). Bill: ${data.bill.billNumber}`,
      );
      handleClose();
      router.refresh();
    }

    setIsSubmitting(false);
  };

  // Handle close
  const handleClose = () => {
    setOptions([]);
    setSelectedPrescriptionId(null);
    setPrescription(null);
    setSelectedTestIds([]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Test Order</DialogTitle>
        </DialogHeader>

        <FieldSet disabled={isSubmitting}>
          {/* Prescription Search */}
          <Field>
            <FieldLabel>Search Prescription</FieldLabel>
            <AdvancedSelect
              value={selectedPrescriptionId || ""}
              onChange={handlePrescriptionSelect}
              onInputChange={searchPrescriptions}
              options={options}
              placeholder="Search by Prescription ID, Patient Name..."
              isLoading={isSearching}
              filterOption={() => true}
            />
          </Field>

          {/* Tests Selection Area */}
          <div
            className={`min-h-[200px] rounded-lg border-2 border-dashed ${
              !selectedPrescriptionId ? "flex items-center justify-center" : ""
            }`}
          >
            {!selectedPrescriptionId ? (
              <p className="text-muted-foreground">No Prescription Selected</p>
            ) : isLoadingTests ? (
              <div className="flex h-[200px] items-center justify-center">
                <Spinner />
              </div>
            ) : prescription ? (
              <div className="space-y-4 p-4">
                {/* Prescription Info */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold">
                    Prescription Information
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">Patient:</span>
                      <div className="font-medium">
                        {prescription.appointment.patient.name} (
                        {prescription.appointment.patient.patientId})
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Doctor:</span>
                      <div className="font-medium">
                        {prescription.doctor.user.name}
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Date:</span>
                      <div className="font-medium">
                        {formatDate(prescription.createdAt)}
                      </div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">
                        Prescription:
                      </span>
                      <div className="font-mono font-medium">
                        {prescription.prescriptionId}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Hospitalization Alert */}
                {prescription.needsHospitalization && (
                  <div className="rounded-lg border border-amber-400 bg-amber-50 p-4 dark:border-amber-600 dark:bg-zinc-950">
                    <div className="flex flex-col gap-2">
                      <p className="flex items-center gap-2 font-medium text-amber-500">
                        <CircleAlert className="size-5" />
                        <span>Hospitalization Recommended</span>
                      </p>
                      {prescription.hospitalizationNotes && (
                        <p className="text-muted-foreground">
                          {prescription.hospitalizationNotes}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Tests List */}
                {availableTests.length === 0 ? (
                  <div className="flex h-[100px] items-center justify-center rounded-lg border bg-muted/30">
                    <p className="text-muted-foreground">
                      No available tests (all tests have been ordered)
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Header with Select All */}
                    <div
                      onClick={() => handleSelectAllChange(!isAllSelected)}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border bg-muted/50 p-3"
                    >
                      <Checkbox
                        checked={isAllSelected}
                        onClick={(e) => e.stopPropagation()}
                        onCheckedChange={(checked) =>
                          handleSelectAllChange(checked === true)
                        }
                      />
                      <span className="font-medium">
                        Select All ({availableTests.length} tests)
                      </span>
                    </div>

                    {/* Test Items */}
                    {availableTests.map((test) => {
                      const isSelected = selectedTestIds.includes(test.id);
                      return (
                        <div
                          key={test.id}
                          onClick={() => handleTestChange(test.id, !isSelected)}
                          className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50 ${
                            isSelected ? "border-primary bg-primary/5" : ""
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Checkbox
                              checked={isSelected}
                              onClick={(e) => e.stopPropagation()}
                              onCheckedChange={(checked) =>
                                handleTestChange(test.id, checked === true)
                              }
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">
                                  {test.testType.name}
                                </span>
                                {test.isOptional && (
                                  <Badge variant="outline" className="text-xs">
                                    Optional
                                  </Badge>
                                )}
                                {test.status === "DECLINED" && (
                                  <Badge variant="outline" className="text-xs">
                                    Previously Skipped
                                  </Badge>
                                )}
                              </div>
                              {test.notes && (
                                <p className="text-sm text-muted-foreground">
                                  {test.notes}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="font-medium">
                            ৳{test.testType.price || 0}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Summary & Actions */}
          <div className="flex items-center justify-between pt-2">
            <div>
              {prescription && availableTests.length > 0 && (
                <>
                  <p className="text-sm text-muted-foreground">
                    Selected: {selectedTestIds.length} test(s)
                  </p>
                  <p className="text-lg font-semibold">
                    Total: ৳{calculateTotal().toLocaleString()}
                  </p>
                </>
              )}
            </div>
            <div className="flex items-center gap-4">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={selectedTestIds.length === 0}
                isLoading={isSubmitting}
              >
                Create Order
              </Button>
            </div>
          </div>
        </FieldSet>
      </DialogContent>
    </Dialog>
  );
}
