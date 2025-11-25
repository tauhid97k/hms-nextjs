"use client";

import {
  AdvancedSelect,
  AdvancedSelectOption,
} from "@/components/ui/advanced-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MultiSelect, Option } from "@/components/ui/multi-select";
import { Textarea } from "@/components/ui/textarea";
import type { Department, Specialization } from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { createDoctorSchema } from "@/schema/doctorSchema";
import { yupResolver } from "@hookform/resolvers/yup";
import { createSafeClient } from "@orpc/client";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { InferType } from "yup";

const safeClient = createSafeClient(client);

type CreateDoctorFormData = InferType<typeof createDoctorSchema>;

type CreateDoctorFormProps = {
  departments: Department[];
  specializations: Specialization[];
};

export function CreateDoctorForm({
  departments,
  specializations,
}: CreateDoctorFormProps) {
  const router = useRouter();
  const form = useForm({
    resolver: yupResolver(createDoctorSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      phone: null,
      bio: null,
      qualification: null,
      consultationFee: undefined,
      hospitalFee: 0,
      isAvailable: true,
      departmentId: null,
      specializationIds: [],
      experiences: null,
      certificates: null,
    },
  });

  const handleSubmit = async (data: CreateDoctorFormData) => {
    const { error } = await safeClient.doctors.create(data);

    if (error) {
      toast.error(error.message || "Failed to create doctor");
      throw error;
    } else {
      toast.success("Doctor created successfully");
      form.reset();
      router.refresh();
    }
  };

  const handleCancel = () => {
    router.back();
  };

  const { isSubmitting } = form.formState;

  // Convert departments and specializations to options
  const departmentOptions: AdvancedSelectOption[] = departments.map((dept) => ({
    value: dept.id,
    label: dept.name,
  }));

  const specializationOptions: Option[] = specializations.map((spec) => ({
    value: spec.id,
    label: spec.name,
  }));

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
      <fieldset disabled={isSubmitting} className="space-y-6">
        {/* User Fields Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Basic Information</h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Full Name</FieldLabel>
                  <Input
                    {...field}
                    value={field.value || ""}
                    placeholder="Dr. John Doe"
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Email</FieldLabel>
                  <Input
                    {...field}
                    value={field.value || ""}
                    type="email"
                    placeholder="doctor@example.com"
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Password</FieldLabel>
                  <Input
                    {...field}
                    value={field.value || ""}
                    type="password"
                    placeholder="••••••••"
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="phone"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Phone</FieldLabel>
                  <Input
                    {...field}
                    value={field.value || ""}
                    type="tel"
                    placeholder="+1234567890"
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>
        </div>

        {/* Professional Information Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Professional Information</h3>

          <Controller
            name="bio"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Bio</FieldLabel>
                <Textarea
                  {...field}
                  value={field.value || ""}
                  placeholder="Brief professional biography..."
                  rows={3}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />

          <Controller
            name="qualification"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Qualification</FieldLabel>
                <Textarea
                  {...field}
                  value={field.value || ""}
                  placeholder="MBBS, MD (Cardiology), Fellowship..."
                  rows={3}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
        </div>

        {/* Department & Specializations (Side by Side) */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Department & Specializations</h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              name="departmentId"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Department</FieldLabel>
                  <AdvancedSelect
                    value={field.value || ""}
                    onChange={field.onChange}
                    options={departmentOptions}
                    placeholder="Select department..."
                    disabled={isSubmitting}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="specializationIds"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Specializations</FieldLabel>
                  <MultiSelect
                    value={specializationOptions.filter((opt) =>
                      (field.value || []).includes(opt.value),
                    )}
                    onChange={(selected) =>
                      field.onChange(selected.map((s) => s.value))
                    }
                    options={specializationOptions}
                    placeholder="Select specializations..."
                    isDisabled={isSubmitting}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>
        </div>

        {/* Fees Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Fee Structure</h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              name="consultationFee"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Consultation Fee</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      field.onChange(value === "" ? undefined : Number(value));
                    }}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="hospitalFee"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Hospital Fee</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? 0}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>
        </div>

        {/* Availability */}
        <div className="space-y-4">
          <Controller
            name="isAvailable"
            control={form.control}
            render={({ field }) => (
              <Field>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="isAvailable"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                  <FieldLabel htmlFor="isAvailable" className="!mb-0">
                    Available for appointments
                  </FieldLabel>
                </div>
              </Field>
            )}
          />
        </div>

        {/* Form Actions */}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Create Doctor
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
