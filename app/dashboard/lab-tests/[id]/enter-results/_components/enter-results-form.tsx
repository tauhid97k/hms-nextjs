"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type {
  TableSection,
  TemplateContent,
  TemplateResultData,
  TextSection,
} from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuArrowLeft } from "react-icons/lu";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

type TestOrder = {
  id: string;
  status: string;
  testType: {
    id: string;
    name: string;
    code?: string;
    price: number;
    lab: { id: string; name: string } | null;
  };
  appointment: {
    patient: {
      id: string;
      patientId: string;
      name: string;
    };
    doctor: {
      user: { name: string };
    } | null;
  } | null;
  prescription: {
    id: string;
    prescriptionId: string | null;
  } | null;
};

type Template = {
  id: string;
  name: string;
  content: TemplateContent;
  isDefault: boolean;
};

type ExistingResult = {
  id: string;
  templateId: string;
  resultData: unknown;
  status: string;
} | null;

type EnterResultsFormProps = {
  testOrder: TestOrder;
  templates: Template[];
  existingResult: ExistingResult;
};

export function EnterResultsForm({
  testOrder,
  templates,
  existingResult,
}: EnterResultsFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize with existing result or default template
  const getInitialTemplateId = () => {
    if (existingResult) return existingResult.templateId;
    const defaultTemplate = templates.find((t) => t.isDefault);
    return defaultTemplate?.id || templates[0]?.id || "";
  };

  const [selectedTemplateId, setSelectedTemplateId] = useState(
    getInitialTemplateId,
  );

  // Initialize result data
  const initializeResultData = (
    content: TemplateContent,
    existing?: unknown,
  ): TemplateResultData => {
    if (existing) return existing as TemplateResultData;

    const data: TemplateResultData = {};
    content.sections.forEach((section) => {
      data[section.id] = {};
      if (section.type === "table") {
        section.rows.forEach((row) => {
          data[section.id][row.id] = "";
        });
      } else if (section.type === "text") {
        data[section.id]["value"] = "";
      }
    });
    return data;
  };

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);
  const [resultData, setResultData] = useState<TemplateResultData>(() => {
    if (!selectedTemplate) return {};
    return initializeResultData(
      selectedTemplate.content,
      existingResult?.resultData,
    );
  });

  // Handle template change
  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const template = templates.find((t) => t.id === templateId);
    if (template) {
      setResultData(initializeResultData(template.content));
    }
  };

  // Update result value
  const updateResultValue = (
    sectionId: string,
    rowIdOrField: string,
    value: string,
  ) => {
    setResultData((prev) => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [rowIdOrField]: value,
      },
    }));
  };

  // Handle submit
  const handleSubmit = async () => {
    if (!selectedTemplateId) {
      toast.error("Please select a template");
      return;
    }

    setIsSubmitting(true);

    // If editing existing result, use resubmit endpoint
    if (existingResult) {
      const { error } = await safeClient.testResults.resubmit({
        id: existingResult.id,
        resultData,
      });

      if (error) {
        toast.error(error.message || "Failed to resubmit results");
        setIsSubmitting(false);
        return;
      }

      toast.success("Results resubmitted for review");
    } else {
      // Create new result
      const { error } = await safeClient.testResults.create({
        testOrderId: testOrder.id,
        templateId: selectedTemplateId,
        resultData,
      });

      if (error) {
        toast.error(error.message || "Failed to submit results");
        setIsSubmitting(false);
        return;
      }

      toast.success("Results submitted for review");
    }

    router.push("/dashboard/lab-tests");
    router.refresh();
  };

  // Render table section
  const renderTableSection = (section: TableSection) => {
    const editableColumn = section.columns.find((c) => c.editable);

    return (
      <div key={section.id} className="rounded-lg border">
        {section.title && (
          <div className="border-b bg-muted/30 px-4 py-3">
            <h4 className="font-medium">{section.title}</h4>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/20">
                {section.columns.map((col) => (
                  <th
                    key={col.id}
                    className={`px-4 py-3 text-left text-sm font-medium ${
                      col.editable ? "w-full" : "whitespace-nowrap"
                    }`}
                  >
                    {col.label}
                    {col.editable && (
                      <span className="ml-1 text-destructive">*</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.rows.map((row, index) => (
                <tr
                  key={row.id}
                  className={index % 2 === 0 ? "bg-background" : "bg-muted/10"}
                >
                  {section.columns.map((col) => (
                    <td key={col.id} className="px-4 py-3 whitespace-nowrap">
                      {col.editable ? (
                        <Input
                          value={resultData[section.id]?.[row.id] || ""}
                          onChange={(e) =>
                            updateResultValue(section.id, row.id, e.target.value)
                          }
                          placeholder="Enter result"
                          className="h-9"
                        />
                      ) : (
                        <span>{row.cells[col.key] || "—"}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {editableColumn && (
          <div className="border-t bg-muted/10 px-4 py-2 text-sm text-muted-foreground">
            Enter values in the &ldquo;{editableColumn.label}&rdquo; column
          </div>
        )}
      </div>
    );
  };

  // Render text section
  const renderTextSection = (section: TextSection) => {
    return (
      <div key={section.id} className="space-y-2">
        <FieldLabel>{section.label}</FieldLabel>
        <Textarea
          value={resultData[section.id]?.["value"] || ""}
          onChange={(e) =>
            updateResultValue(section.id, "value", e.target.value)
          }
          placeholder={section.placeholder}
          rows={section.rows || 4}
          className="resize-none"
        />
      </div>
    );
  };

  if (templates.length === 0) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-medium">Enter Test Results</h1>
            <p className="text-sm text-muted-foreground">
              {testOrder.testType.name}
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/dashboard/lab-tests">
              <LuArrowLeft className="icon" />
              Go Back
            </Link>
          </Button>
        </div>

        <div className="rounded-xl border bg-card p-8 text-center">
          <p className="text-muted-foreground">
            No templates available for this test type.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Please create a template first in Test Templates.
          </p>
          <Button asChild className="mt-4" variant="outline">
            <Link href="/dashboard/test-templates">Go to Test Templates</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium">
            {existingResult ? "Edit Test Results" : "Enter Test Results"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {testOrder.testType.name} for{" "}
            {testOrder.appointment?.patient.name || "Unknown Patient"}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard/lab-tests">
            <LuArrowLeft className="icon" />
            Go Back
          </Link>
        </Button>
      </div>

      {/* Test & Patient Info - 2 Column Layout */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">
            Test Information
          </h3>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Test:</span>{" "}
              <span className="font-medium">{testOrder.testType.name}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Code:</span>{" "}
              <span>{testOrder.testType.code}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Lab:</span>{" "}
              <span>{testOrder.testType.lab?.name || "—"}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Status:</span>{" "}
              <Badge
                variant={
                  testOrder.status === "NEEDS_REVISION" ? "destructive" : "warning"
                }
              >
                {testOrder.status === "NEEDS_REVISION"
                  ? "Needs Revision"
                  : "In Progress"}
              </Badge>
            </div>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">
            Patient Information
          </h3>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Name:</span>{" "}
              <span className="font-medium">
                {testOrder.appointment?.patient.name || "—"}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">ID:</span>{" "}
              <span>{testOrder.appointment?.patient.patientId || "—"}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Doctor:</span>{" "}
              <span>{testOrder.appointment?.doctor?.user.name || "—"}</span>
            </div>
            {testOrder.prescription && (
              <div>
                <span className="text-muted-foreground">Rx:</span>{" "}
                <span>
                  {testOrder.prescription.prescriptionId ||
                    testOrder.prescription.id}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Result Entry Form - Full Width */}
      <div className="rounded-xl border bg-card p-6">
        {/* Template Selection */}
        <div className="mb-6 space-y-2">
          <FieldLabel>Report Template</FieldLabel>
          <Select
            value={selectedTemplateId}
            onValueChange={handleTemplateChange}
            disabled={!!existingResult}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a template" />
            </SelectTrigger>
            <SelectContent>
              {templates.map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  {template.name}
                  {template.isDefault && " (Default)"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {existingResult && (
            <p className="text-xs text-muted-foreground">
              Template cannot be changed when editing existing results.
            </p>
          )}
        </div>

        {/* Result Entry Sections - Full Width */}
        {selectedTemplate && (
          <div className="space-y-6">
            {selectedTemplate.content.sections.map((section) => {
              if (section.type === "table") {
                return renderTableSection(section as TableSection);
              } else if (section.type === "text") {
                return renderTextSection(section as TextSection);
              }
              return null;
            })}
          </div>
        )}
      </div>

      {/* Submit Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSubmit}
          isLoading={isSubmitting}
          disabled={!selectedTemplateId}
          size="lg"
        >
          {existingResult ? "Resubmit for Review" : "Submit for Review"}
        </Button>
      </div>
    </div>
  );
}
