"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Spinner from "@/components/ui/spinner";
import type {
  TableSection,
  TemplateContent,
  TemplateResultData,
  TextSection,
} from "@/lib/dataTypes";
import { formatDateTime } from "@/lib/date-format";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useState } from "react";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

type ViewResultModalProps = {
  resultId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type TestResult = {
  id: string;
  status: string;
  resultData: TemplateResultData;
  reviewNotes: string | null;
  completedAt: string | Date | null;
  createdAt: string | Date;
  template: {
    id: string;
    name: string;
    content: TemplateContent;
  };
  testOrder: {
    id: string;
    testType: {
      id: string;
      name: string;
      code: string;
    };
    appointment: {
      patient: {
        id: string;
        patientId: string;
        name: string;
      };
    } | null;
  };
  initiatedByUser: { id: string; name: string };
  reviewedByUser: { id: string; name: string } | null;
};

export function ViewResultModal({
  resultId,
  open,
  onOpenChange,
}: ViewResultModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);

  // Fetch result when modal opens
  const handleOpen = async () => {
    if (!resultId) return;

    setIsLoading(true);
    try {
      const { data, error } = await safeClient.testResults.getOne(resultId);

      if (error) {
        toast.error(error.message || "Failed to load result");
        handleClose();
        return;
      }

      setResult(data as unknown as TestResult);
    } catch {
      toast.error("Failed to load result");
      handleClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setResult(null);
    onOpenChange(false);
  };

  // Fetch data when modal opens
  if (open && !result && !isLoading && resultId) {
    handleOpen();
  }

  // Render table section with results
  const renderTableSection = (section: TableSection) => {
    const sectionResults = result?.resultData[section.id] || {};

    return (
      <div key={section.id} className="rounded-lg border">
        {section.title && (
          <div className="border-b bg-muted/30 px-4 py-2">
            <h4 className="font-medium">{section.title}</h4>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/20">
                {section.columns.map((col) => (
                  <th
                    key={col.id}
                    className="px-3 py-2 text-left font-medium"
                    style={{ width: col.width }}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.rows.map((row) => (
                <tr key={row.id} className="border-b last:border-0">
                  {section.columns.map((col) => (
                    <td key={col.id} className="px-3 py-2">
                      {col.editable ? (
                        <span className="font-medium">
                          {sectionResults[row.id] || "—"}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          {row.cells[col.key] || "—"}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Render text section with results
  const renderTextSection = (section: TextSection) => {
    const sectionResults = result?.resultData[section.id] || {};
    const value = sectionResults["value"] || "";

    return (
      <div key={section.id} className="rounded-lg border p-4">
        <h4 className="mb-2 font-medium">{section.label}</h4>
        <p className="whitespace-pre-wrap text-sm text-muted-foreground">
          {value || "No content"}
        </p>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Test Results</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex h-60 items-center justify-center">
            <Spinner />
          </div>
        ) : !result ? (
          <div className="flex h-40 items-center justify-center text-muted-foreground">
            No result found
          </div>
        ) : (
          <div className="space-y-6">
            {/* Result Info */}
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-medium">
                  {result.testOrder.testType.name}
                </h3>
                <Badge variant="warning">In Review</Badge>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Patient:</span>{" "}
                  <span className="font-medium">
                    {result.testOrder.appointment?.patient.name || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Patient ID:</span>{" "}
                  <span>
                    {result.testOrder.appointment?.patient.patientId || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Template:</span>{" "}
                  <span>{result.template.name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Submitted by:</span>{" "}
                  <span>{result.initiatedByUser.name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Submitted at:</span>{" "}
                  <span>{formatDateTime(result.createdAt)}</span>
                </div>
              </div>
            </div>

            {/* Results Display */}
            <div className="max-h-[400px] space-y-4 overflow-y-auto pr-2">
              {result.template.content.sections.map((section) => {
                if (section.type === "table") {
                  return renderTableSection(section as TableSection);
                } else if (section.type === "text") {
                  return renderTextSection(section as TextSection);
                }
                return null;
              })}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end">
              <Button variant="outline" onClick={handleClose}>
                Close
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
