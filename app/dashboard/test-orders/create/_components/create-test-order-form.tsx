"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import Spinner from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/lib/date-format";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { PrescriptionAsyncSelect } from "./prescription-async-select";

const safeClient = createSafeClient(client);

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

type CreatedOrderResult = {
  bill: {
    id: string;
    billNumber: string;
    totalAmount: number;
    status: string;
  };
  orderedCount: number;
  declinedCount: number;
};

export function CreateTestOrderForm() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("order");
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState<
    string | null
  >(null);
  const [prescription, setPrescription] =
    useState<PrescriptionWithTests | null>(null);
  const [isLoadingTests, setIsLoadingTests] = useState(false);
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrderResult | null>(
    null,
  );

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
        // Pre-select all pending mandatory tests
        const pendingMandatoryTests = data.tests
          .filter(
            (t: PrescriptionTest) => t.status === "PENDING" && !t.isOptional,
          )
          .map((t: PrescriptionTest) => t.id);
        setSelectedTestIds(pendingMandatoryTests);
      }

      setIsLoadingTests(false);
    },
    [],
  );

  // Handle prescription selection
  const handlePrescriptionSelect = (prescriptionId: string | null) => {
    setSelectedPrescriptionId(prescriptionId);
    setCreatedOrder(null);
    if (prescriptionId) {
      fetchPrescriptionDetails(prescriptionId);
    } else {
      setPrescription(null);
      setSelectedTestIds([]);
    }
  };

  // Get pending tests
  const pendingTests =
    prescription?.tests.filter((t) => t.status === "PENDING") || [];

  // Toggle single test
  const toggleTest = (testId: string) => {
    setSelectedTestIds((prev) =>
      prev.includes(testId)
        ? prev.filter((id) => id !== testId)
        : [...prev, testId],
    );
  };

  // Toggle all tests
  const toggleAllTests = () => {
    if (selectedTestIds.length === pendingTests.length) {
      setSelectedTestIds([]);
    } else {
      setSelectedTestIds(pendingTests.map((t) => t.id));
    }
  };

  // Get checkbox state for header
  const getHeaderCheckboxState = (): boolean | "indeterminate" => {
    if (selectedTestIds.length === 0) return false;
    if (selectedTestIds.length === pendingTests.length) return true;
    return "indeterminate";
  };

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
        `Created ${data.orderedCount} test order(s). Bill generated: ${data.bill.billNumber}`,
      );
      setCreatedOrder(data);
      setActiveTab("invoice");
    }

    setIsSubmitting(false);
  };

  // Handle cancel
  const handleCancel = () => {
    router.back();
  };

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="mb-4">
        <TabsTrigger value="order">Test Order</TabsTrigger>
        <TabsTrigger value="invoice" disabled={!createdOrder}>
          Preview Invoice
        </TabsTrigger>
      </TabsList>

      <TabsContent value="order">
        <div className="rounded-xl border bg-card p-6">
          <div className="space-y-6">
            {/* Prescription Search */}
            <Field>
              <FieldLabel>Search Prescription</FieldLabel>
              <PrescriptionAsyncSelect
                value={selectedPrescriptionId}
                onChange={handlePrescriptionSelect}
              />
            </Field>

            {/* Tests Selection Area */}
            <div
              className={`min-h-[300px] rounded-lg border-2 border-dashed ${
                !selectedPrescriptionId
                  ? "flex items-center justify-center"
                  : ""
              }`}
            >
              {!selectedPrescriptionId ? (
                <p className="text-muted-foreground">
                  No Prescription Selected
                </p>
              ) : isLoadingTests ? (
                <div className="flex h-[300px] items-center justify-center">
                  <Spinner className="size-10" />
                </div>
              ) : prescription ? (
                <div className="space-y-4 p-4">
                  {/* Prescription Info */}
                  <div className="grid gap-4 rounded-lg border bg-muted/30 p-4 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-muted-foreground">Patient</p>
                      <p className="font-medium">
                        {prescription.appointment.patient.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {prescription.appointment.patient.patientId} • Age:{" "}
                        {prescription.appointment.patient.age}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Doctor</p>
                      <p className="font-medium">
                        {prescription.doctor.user.name}
                      </p>
                      {prescription.doctor.department && (
                        <p className="text-sm text-muted-foreground">
                          {prescription.doctor.department.name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Hospitalization Alert */}
                  {prescription.needsHospitalization && (
                    <div className="rounded-lg border border-amber-400 bg-amber-50 p-4 dark:border-amber-600 dark:bg-zinc-950">
                      <p className="font-medium text-amber-600 dark:text-amber-500">
                        ⚠️ Hospitalization Recommended
                      </p>
                      {prescription.hospitalizationNotes && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {prescription.hospitalizationNotes}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Tests List */}
                  {pendingTests.length === 0 ? (
                    <div className="flex h-[150px] items-center justify-center rounded-lg border bg-muted/30">
                      <p className="text-muted-foreground">
                        No pending tests available for this prescription
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Header with Select All */}
                      <div className="flex items-center gap-3 rounded-lg border bg-muted/50 p-3">
                        <Checkbox
                          checked={getHeaderCheckboxState()}
                          onCheckedChange={toggleAllTests}
                        />
                        <p className="font-medium">
                          Select All ({pendingTests.length} tests)
                        </p>
                      </div>

                      {/* Test Items */}
                      {pendingTests.map((test) => {
                        const isSelected = selectedTestIds.includes(test.id);
                        return (
                          <div
                            key={test.id}
                            onClick={() => toggleTest(test.id)}
                            className={`flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors hover:bg-muted/50 ${
                              isSelected ? "border-primary bg-primary/5" : ""
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={() => toggleTest(test.id)}
                              />
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-medium">
                                    {test.testType.name}
                                  </p>
                                  {test.isOptional && (
                                    <Badge
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      Optional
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
                            <p className="font-medium">
                              ৳{test.testType.price || 0}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {/* Summary & Actions */}
            <div className="flex items-center justify-between border-t pt-6">
              <div>
                {prescription && pendingTests.length > 0 && (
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
                <Button variant="outline" onClick={handleCancel}>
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
          </div>
        </div>
      </TabsContent>

      <TabsContent value="invoice">
        <div className="rounded-xl border bg-card p-6">
          {createdOrder && prescription ? (
            <div className="space-y-6">
              {/* Invoice Header */}
              <div className="border-b pb-4 text-center">
                <h2 className="text-xl font-semibold">Test Order Invoice</h2>
                <p className="text-sm text-muted-foreground">
                  Bill No: {createdOrder.bill.billNumber}
                </p>
              </div>

              {/* Patient & Prescription Info */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Patient</p>
                  <p className="font-medium">
                    {prescription.appointment.patient.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {prescription.appointment.patient.patientId}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Prescription</p>
                  <p className="font-mono font-medium">
                    {prescription.prescriptionId}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(prescription.createdAt)}
                  </p>
                </div>
              </div>

              {/* Ordered Tests */}
              <div className="space-y-2">
                <h3 className="font-medium">Ordered Tests</h3>
                <div className="rounded-lg border">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="p-3 text-left text-sm font-medium">
                          Test
                        </th>
                        <th className="p-3 text-right text-sm font-medium">
                          Price
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {prescription.tests
                        .filter((t) => selectedTestIds.includes(t.id))
                        .map((test) => (
                          <tr key={test.id} className="border-b last:border-0">
                            <td className="p-3">{test.testType.name}</td>
                            <td className="p-3 text-right">
                              ৳{test.testType.price || 0}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-muted/30 font-semibold">
                        <td className="p-3">Total</td>
                        <td className="p-3 text-right">
                          ৳{createdOrder.bill.totalAmount.toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Payment Status */}
              <div className="flex items-center justify-between rounded-lg border bg-muted/30 p-4">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Payment Status
                  </p>
                  <Badge
                    variant={
                      createdOrder.bill.status === "PAID"
                        ? "success"
                        : createdOrder.bill.status === "PARTIAL"
                          ? "warning"
                          : "secondary"
                    }
                  >
                    {createdOrder.bill.status}
                  </Badge>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Amount Due</p>
                  <p className="text-lg font-semibold">
                    ৳{createdOrder.bill.totalAmount.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-4 border-t pt-4">
                <Button
                  variant="outline"
                  onClick={() =>
                    router.push(
                      `/dashboard/bills/${createdOrder.bill.id}` as "/dashboard/bills",
                    )
                  }
                >
                  View Bill Details
                </Button>
                <Button
                  onClick={() =>
                    router.push("/dashboard/test-orders" as "/dashboard/tests")
                  }
                >
                  Back to Test Orders
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex h-[300px] items-center justify-center">
              <p className="text-muted-foreground">
                Create an order to see the invoice preview
              </p>
            </div>
          )}
        </div>
      </TabsContent>
    </Tabs>
  );
}
