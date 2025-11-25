"use client";

import {
  AdvancedSelect,
  AdvancedSelectOption,
} from "@/components/ui/advanced-select";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type {
  Medicine,
  MedicineInstruction,
  Prescription,
  TestType,
} from "@/lib/dataTypes";
import { formatDate } from "@/lib/date-format";
import { client } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { updatePrescriptionSchema } from "@/schema/prescriptionSchema";
import { yupResolver } from "@hookform/resolvers/yup";
import { createSafeClient } from "@orpc/client";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { LuCalendar, LuPlus, LuTrash2 } from "react-icons/lu";
import { toast } from "sonner";
import type { InferType } from "yup";

const safeClient = createSafeClient(client);

type UpdatePrescriptionData = InferType<typeof updatePrescriptionSchema>;

type PrescriptionWithDetails = Prescription & {
  items: Array<{
    id: string;
    medicineId: string;
    instructionId: string | null;
    duration: string | null;
    notes: string | null;
    isOptional: boolean;
  }>;
  tests: Array<{
    id: string;
    testTypeId: string;
    notes: string | null;
    isOptional: boolean;
  }>;
};

type UpdatePrescriptionFormProps = {
  prescription: PrescriptionWithDetails;
  medicines: Medicine[];
  instructions: MedicineInstruction[];
  testTypes: TestType[];
};

export function UpdatePrescriptionForm({
  prescription,
  medicines,
  instructions,
  testTypes,
}: UpdatePrescriptionFormProps) {
  const router = useRouter();
  const form = useForm<UpdatePrescriptionData>({
    resolver: yupResolver(updatePrescriptionSchema),
    defaultValues: {
      notes: prescription.notes,
      followUpDate: prescription.followUpDate
        ? new Date(prescription.followUpDate)
        : null,
      needsHospitalization: prescription.needsHospitalization || false,
      hospitalizationNotes: prescription.hospitalizationNotes || null,
      items: prescription.items.map((item) => ({
        medicineId: item.medicineId,
        instructionId: item.instructionId,
        duration: item.duration,
        notes: item.notes,
        isOptional: item.isOptional,
      })),
      tests: prescription.tests.map((test) => ({
        testTypeId: test.testTypeId,
        notes: test.notes,
        isOptional: test.isOptional,
      })),
    },
  });

  const handleSubmit = async (data: UpdatePrescriptionData) => {
    const { error } = await safeClient.prescriptions.update({
      id: prescription.id,
      appointmentId: prescription.appointmentId,
      doctorId: prescription.doctorId,
      ...data,
    });

    if (error) {
      toast.error(error.message || "Failed to update prescription");
      throw error;
    } else {
      toast.success("Prescription updated successfully");
      router.push("/dashboard/prescriptions");
      router.refresh();
    }
  };

  const handleCancel = () => {
    router.back();
  };

  const { isSubmitting } = form.formState;

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const {
    fields: testFields,
    append: appendTest,
    remove: removeTest,
  } = useFieldArray({
    control: form.control,
    name: "tests",
  });

  // Convert medicines to options
  const medicineOptions: AdvancedSelectOption[] = medicines.map((medicine) => ({
    value: medicine.id,
    label: `${medicine.name}${medicine.strength ? ` (${medicine.strength})` : ""}${medicine.genericName ? ` - ${medicine.genericName}` : ""}`,
  }));

  // Convert instructions to options
  const instructionOptions = instructions.map((instruction) => ({
    value: instruction.id,
    label: instruction.name,
  }));

  // Convert test types to options
  const testTypeOptions = testTypes.map((test) => ({
    value: test.id,
    label: test.name,
  }));

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
      <FieldSet disabled={isSubmitting}>
        {/* Medicines Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">Medicines</h3>
            {fields.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  append({
                    medicineId: "",
                    instructionId: null,
                    duration: null,
                    notes: null,
                    isOptional: false,
                  })
                }
                className="gap-2"
              >
                <LuPlus className="size-4" />
                Add Medicine
              </Button>
            )}
          </div>

          {fields.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-12 text-center">
              <p className="mb-3 text-sm text-muted-foreground">
                No medicines added yet
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  append({
                    medicineId: "",
                    instructionId: null,
                    duration: null,
                    notes: null,
                    isOptional: false,
                  })
                }
                className="gap-2"
              >
                <LuPlus className="size-4" />
                Add Medicine
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="space-y-4 rounded-lg border bg-muted/30 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Medicine {index + 1}
                    </h4>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => remove(index)}
                      className="size-8 p-0"
                    >
                      <LuTrash2 className="size-4" />
                    </Button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {/* Medicine Selection */}
                    <Controller
                      name={`items.${index}.medicineId`}
                      control={form.control}
                      render={({ field: controllerField, fieldState }) => (
                        <Field
                          data-invalid={fieldState.invalid}
                          className="sm:col-span-2"
                        >
                          <FieldLabel>
                            Medicine <span className="text-destructive">*</span>
                          </FieldLabel>
                          <AdvancedSelect
                            value={controllerField.value || ""}
                            onChange={controllerField.onChange}
                            options={medicineOptions}
                            placeholder="Search and select medicine"
                            emptyMessage="No medicines found"
                          />
                          <FieldError errors={[fieldState.error]} />
                        </Field>
                      )}
                    />

                    {/* Instruction */}
                    <Controller
                      name={`items.${index}.instructionId`}
                      control={form.control}
                      render={({ field: controllerField, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel>Dosage Instructions</FieldLabel>
                          <Select
                            value={controllerField.value || ""}
                            onValueChange={controllerField.onChange}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select instruction" />
                            </SelectTrigger>
                            <SelectContent>
                              {instructionOptions.map((option) => (
                                <SelectItem
                                  key={option.value}
                                  value={option.value}
                                >
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FieldError errors={[fieldState.error]} />
                        </Field>
                      )}
                    />

                    {/* Duration */}
                    <Controller
                      name={`items.${index}.duration`}
                      control={form.control}
                      render={({ field: controllerField, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel>Duration</FieldLabel>
                          <Input
                            {...controllerField}
                            value={controllerField.value || ""}
                            placeholder="e.g., 7 days, 2 weeks"
                          />
                          <FieldError errors={[fieldState.error]} />
                        </Field>
                      )}
                    />

                    {/* Item Notes */}
                    <Controller
                      name={`items.${index}.notes`}
                      control={form.control}
                      render={({ field: controllerField, fieldState }) => (
                        <Field
                          data-invalid={fieldState.invalid}
                          className="sm:col-span-2"
                        >
                          <FieldLabel>Additional Notes</FieldLabel>
                          <Textarea
                            {...controllerField}
                            value={controllerField.value || ""}
                            placeholder="Any special instructions for this medicine..."
                            rows={2}
                          />
                          <FieldError errors={[fieldState.error]} />
                        </Field>
                      )}
                    />

                    {/* Is Optional Checkbox */}
                    <Controller
                      name={`items.${index}.isOptional`}
                      control={form.control}
                      render={({ field: controllerField }) => (
                        <div className="flex items-center gap-2 sm:col-span-2">
                          <Checkbox
                            id={`medicine-optional-${index}`}
                            checked={controllerField.value}
                            onCheckedChange={controllerField.onChange}
                          />
                          <label
                            htmlFor={`medicine-optional-${index}`}
                            className="cursor-pointer text-sm text-muted-foreground"
                          >
                            Is Optional (Patient can choose)
                          </label>
                        </div>
                      )}
                    />
                  </div>

                  {/* Add Another Button */}
                  <div className="flex justify-end pt-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        append({
                          medicineId: "",
                          instructionId: null,
                          duration: null,
                          notes: null,
                          isOptional: false,
                        })
                      }
                      className="gap-2"
                    >
                      <LuPlus className="size-4" />
                      Add Another
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tests Section */}
        {testTypes.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Recommended Tests</h3>
              {testFields.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    appendTest({
                      testTypeId: "",
                      notes: null,
                      isOptional: false,
                    })
                  }
                  className="gap-2"
                >
                  <LuPlus className="size-4" />
                  Add Test
                </Button>
              )}
            </div>

            {testFields.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-12 text-center">
                <p className="mb-3 text-sm text-muted-foreground">
                  No tests added yet
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    appendTest({
                      testTypeId: "",
                      notes: null,
                      isOptional: false,
                    })
                  }
                  className="gap-2"
                >
                  <LuPlus className="size-4" />
                  Add Test
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {testFields.map((field, index) => (
                  <div
                    key={field.id}
                    className="space-y-4 rounded-lg border bg-muted/30 p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h4 className="text-sm font-medium text-muted-foreground">
                        Test {index + 1}
                      </h4>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => removeTest(index)}
                        className="size-8 p-0"
                      >
                        <LuTrash2 className="size-4" />
                      </Button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      {/* Test Selection */}
                      <Controller
                        name={`tests.${index}.testTypeId`}
                        control={form.control}
                        render={({ field: controllerField, fieldState }) => (
                          <Field
                            data-invalid={fieldState.invalid}
                            className="sm:col-span-2"
                          >
                            <FieldLabel>
                              Test <span className="text-destructive">*</span>
                            </FieldLabel>
                            <AdvancedSelect
                              value={controllerField.value || ""}
                              onChange={controllerField.onChange}
                              options={testTypeOptions}
                              placeholder="Search and select test"
                              emptyMessage="No tests found"
                            />
                            <FieldError errors={[fieldState.error]} />
                          </Field>
                        )}
                      />

                      {/* Test Notes */}
                      <Controller
                        name={`tests.${index}.notes`}
                        control={form.control}
                        render={({ field: controllerField, fieldState }) => (
                          <Field
                            data-invalid={fieldState.invalid}
                            className="sm:col-span-2"
                          >
                            <FieldLabel>Notes</FieldLabel>
                            <Textarea
                              {...controllerField}
                              value={controllerField.value || ""}
                              placeholder="Special instructions for this test..."
                              rows={2}
                            />
                            <FieldError errors={[fieldState.error]} />
                          </Field>
                        )}
                      />

                      {/* Is Optional Checkbox */}
                      <Controller
                        name={`tests.${index}.isOptional`}
                        control={form.control}
                        render={({ field: controllerField }) => (
                          <div className="flex items-center gap-2 sm:col-span-2">
                            <Checkbox
                              id={`test-optional-${index}`}
                              checked={controllerField.value}
                              onCheckedChange={controllerField.onChange}
                            />
                            <label
                              htmlFor={`test-optional-${index}`}
                              className="cursor-pointer text-sm text-muted-foreground"
                            >
                              Is Optional (Patient can choose)
                            </label>
                          </div>
                        )}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* General Notes */}
        <Controller
          name="notes"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>General Notes & Advice</FieldLabel>
              <Textarea
                {...field}
                value={field.value || ""}
                placeholder="Diagnosis, general advice, precautions, lifestyle recommendations..."
                rows={5}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        {/* Hospitalization Recommendation */}
        <div className="rounded-lg border border-border bg-muted/30 p-4">
          <Controller
            name="needsHospitalization"
            control={form.control}
            render={({ field }) => (
              <div className="flex items-start gap-3">
                <Checkbox
                  id="needsHospitalization"
                  checked={field.value}
                  onCheckedChange={(checked) => {
                    field.onChange(!!checked);
                    if (!checked) {
                      form.setValue("hospitalizationNotes", null);
                    }
                  }}
                  className="mt-0.5"
                />
                <div className="flex flex-1 flex-col gap-1">
                  <label
                    htmlFor="needsHospitalization"
                    className="cursor-pointer text-sm font-medium"
                  >
                    Patient Needs Hospitalization
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Check this if the patient requires admission for further
                    treatment
                  </p>
                </div>
              </div>
            )}
          />

          {form.watch("needsHospitalization") && (
            <Controller
              name="hospitalizationNotes"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="mt-3">
                  <FieldLabel>Hospitalization Notes</FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value || ""}
                    placeholder="Reason for hospitalization, recommended ward, urgency level..."
                    rows={3}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          )}
        </div>

        {/* Follow-up Date */}
        <Controller
          name="followUpDate"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>Follow-up Date (Optional)</FieldLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "h-10 w-full justify-start gap-2 rounded-md border-2 border-input bg-background px-3 py-2 text-sm font-light transition-[color,box-shadow] hover:bg-background focus-visible:border-primary focus-visible:outline-hidden",
                      !field.value && "text-muted-foreground",
                    )}
                  >
                    <LuCalendar className="size-4 text-muted-foreground" />
                    {field.value
                      ? formatDate(field.value)
                      : "Select follow-up date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value ? new Date(field.value) : undefined}
                    onSelect={(date) => field.onChange(date || null)}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        {/* Form Actions */}
        <div className="flex justify-end gap-3 border-t pt-4">
          <Button type="button" variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Update Prescription
          </Button>
        </div>
      </FieldSet>
    </form>
  );
}
