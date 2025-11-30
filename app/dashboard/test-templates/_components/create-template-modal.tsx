"use client";

import {
  AdvancedSelect,
  AdvancedSelectOption,
} from "@/components/ui/advanced-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { TemplateContent, TestType } from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

interface CreateTemplateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  testTypes: TestType[];
  preselectedTestTypeId?: string;
}

interface FormData {
  testTypeId: string;
  name: string;
  isDefault: boolean;
}

// Default empty template content
const defaultContent: TemplateContent = {
  sections: [
    {
      type: "table",
      id: "main_table",
      title: "Test Results",
      columns: [
        {
          id: "col_param",
          key: "parameter",
          label: "Parameter",
          width: "35%",
          editable: false,
        },
        {
          id: "col_result",
          key: "result",
          label: "Result",
          width: "20%",
          editable: true,
        },
        {
          id: "col_unit",
          key: "unit",
          label: "Unit",
          width: "15%",
          editable: false,
        },
        {
          id: "col_range",
          key: "range",
          label: "Normal Range",
          width: "30%",
          editable: false,
        },
      ],
      rows: [
        {
          id: "row_1",
          cells: { parameter: "Parameter 1", unit: "", range: "" },
        },
        {
          id: "row_2",
          cells: { parameter: "Parameter 2", unit: "", range: "" },
        },
        {
          id: "row_3",
          cells: { parameter: "Parameter 3", unit: "", range: "" },
        },
      ],
    },
    {
      type: "text",
      id: "remarks",
      label: "Remarks",
      placeholder: "Enter any additional observations...",
      rows: 3,
    },
  ],
};

export const CreateTemplateModal = ({
  open,
  onOpenChange,
  testTypes,
  preselectedTestTypeId,
}: CreateTemplateModalProps) => {
  const router = useRouter();

  const {
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<FormData>({
    defaultValues: {
      testTypeId: preselectedTestTypeId || "",
      name: "",
      isDefault: false,
    },
  });

  // Update testTypeId when preselectedTestTypeId changes
  useEffect(() => {
    if (preselectedTestTypeId) {
      setValue("testTypeId", preselectedTestTypeId);
    }
  }, [preselectedTestTypeId, setValue]);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (open) {
      reset({
        testTypeId: preselectedTestTypeId || "",
        name: "",
        isDefault: false,
      });
    }
  }, [open, preselectedTestTypeId, reset]);

  // Convert test types to options
  const testTypeOptions: AdvancedSelectOption[] = testTypes.map((test) => ({
    value: test.id,
    label: `${test.name} (${test.code})`,
  }));

  const onSubmit = async (data: FormData) => {
    if (!data.testTypeId) {
      toast.error("Please select a test type");
      return;
    }

    const { data: template, error } = await safeClient.testTemplates.create({
      testTypeId: data.testTypeId,
      name: data.name,
      content: defaultContent,
      isDefault: data.isDefault,
    });

    if (error) {
      toast.error(error.message || "Failed to create template");
      return;
    }

    toast.success("Template created successfully");
    onOpenChange(false);
    router.refresh();

    // Navigate to edit page to customize the template
    if (template?.id) {
      router.push(`/dashboard/test-templates/${template.id}/edit`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Template</DialogTitle>
          <DialogDescription>
            Create a new report template. You&apos;ll be able to customize the
            layout after creation.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldSet disabled={isSubmitting}>
            <Controller
              name="testTypeId"
              control={control}
              rules={{ required: "Test type is required" }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="testTypeId">Test Type</FieldLabel>
                  <AdvancedSelect
                    options={testTypeOptions}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Select test type..."
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="name"
              control={control}
              rules={{ required: "Template name is required" }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="name">Template Name</FieldLabel>
                  <Input
                    {...field}
                    id="name"
                    placeholder="e.g., CBC Standard, CBC Detailed"
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="isDefault"
              control={control}
              render={({ field }) => (
                <Field>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      id="isDefault"
                    />
                    <FieldLabel
                      htmlFor="isDefault"
                      className="!mb-0 cursor-pointer"
                    >
                      Set as Default Template
                    </FieldLabel>
                  </div>
                </Field>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={isSubmitting}>
                Create & Edit
              </Button>
            </DialogFooter>
          </FieldSet>
        </form>
      </DialogContent>
    </Dialog>
  );
};
