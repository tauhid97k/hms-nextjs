"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldLabel } from "@/components/ui/field";
import Spinner from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type {
  TableSection,
  TemplateContent,
  TemplateResultData,
  TextSection,
} from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuCheck, LuX } from "react-icons/lu";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

type TestResult = {
  id: string;
  status: string;
  template: {
    id: string;
    name: string;
  };
  testOrder: {
    id: string;
    testType: {
      id: string;
      name: string;
      code: string;
      lab?: { id: string; name: string } | null;
    };
    appointment: {
      patient: {
        id: string;
        patientId: string;
        name: string;
      };
    } | null;
  };
  initiatedByUser: {
    id: string;
    name: string;
  };
};

type FullTestResult = {
  id: string;
  status: string;
  resultData: TemplateResultData;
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
};

type ReviewResultModalProps = {
  result: TestResult | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialAction?: "approve" | "reject";
};

export function ReviewResultModal({
  result,
  open,
  onOpenChange,
  initialAction = "approve",
}: ReviewResultModalProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fullResult, setFullResult] = useState<FullTestResult | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");

  // Fetch full result when modal opens
  const handleOpen = async () => {
    if (!result) return;

    setIsLoading(true);
    try {
      const { data, error } = await safeClient.testResults.getOne(result.id);

      if (error) {
        toast.error(error.message || "Failed to load result");
        handleClose();
        return;
      }

      setFullResult(data as unknown as FullTestResult);
    } catch {
      toast.error("Failed to load result");
      handleClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setFullResult(null);
    setReviewNotes("");
    onOpenChange(false);
  };

  // Approve result
  const handleApprove = async () => {
    if (!result) return;

    setIsSubmitting(true);
    const { error } = await safeClient.testResults.approve({
      id: result.id,
      reviewNotes: reviewNotes || undefined,
    });

    if (error) {
      toast.error(error.message || "Failed to approve result");
      setIsSubmitting(false);
      return;
    }

    toast.success("Result approved successfully");
    handleClose();
    router.refresh();
  };

  // Reject result
  const handleReject = async () => {
    if (!result) return;

    if (!reviewNotes.trim()) {
      toast.error("Please provide review notes for rejection");
      return;
    }

    setIsSubmitting(true);
    const { error } = await safeClient.testResults.reject({
      id: result.id,
      reviewNotes,
    });

    if (error) {
      toast.error(error.message || "Failed to reject result");
      setIsSubmitting(false);
      return;
    }

    toast.success("Result sent for revision");
    handleClose();
    router.refresh();
  };

  // Fetch data when modal opens
  if (open && !fullResult && !isLoading && result) {
    handleOpen();
  }

  // Render table section with results
  const renderTableSection = (section: TableSection) => {
    const sectionResults = fullResult?.resultData[section.id] || {};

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
                        <span className="font-medium text-primary">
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
    const sectionResults = fullResult?.resultData[section.id] || {};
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
          <DialogTitle>
            {initialAction === "reject" ? "Reject Test Result" : "Approve Test Result"}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex h-60 items-center justify-center">
            <Spinner />
          </div>
        ) : !fullResult ? (
          <div className="flex h-40 items-center justify-center text-muted-foreground">
            No result found
          </div>
        ) : (
          <div className="space-y-6">
            {/* Result Info */}
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-medium">
                  {fullResult.testOrder.testType.name}
                </h3>
                <Badge variant="warning">In Review</Badge>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Patient:</span>{" "}
                  <span className="font-medium">
                    {fullResult.testOrder.appointment?.patient.name || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Patient ID:</span>{" "}
                  <span>
                    {fullResult.testOrder.appointment?.patient.patientId || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Template:</span>{" "}
                  <span>{fullResult.template.name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Submitted by:</span>{" "}
                  <span>{fullResult.initiatedByUser.name}</span>
                </div>
              </div>
            </div>

            {/* Results Display */}
            <div className="max-h-[300px] space-y-4 overflow-y-auto pr-2">
              {fullResult.template.content.sections.map((section) => {
                if (section.type === "table") {
                  return renderTableSection(section as TableSection);
                } else if (section.type === "text") {
                  return renderTextSection(section as TextSection);
                }
                return null;
              })}
            </div>

            {/* Review Notes */}
            <div className="space-y-2">
              <FieldLabel>
                Review Notes{" "}
                <span className="text-muted-foreground">
                  (required for rejection)
                </span>
              </FieldLabel>
              <Textarea
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Add notes about this result..."
                rows={3}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
                isLoading={isSubmitting}
                disabled={!reviewNotes.trim()}
              >
                <LuX className="icon" />
                Reject
              </Button>
              <Button
                variant="default"
                onClick={handleApprove}
                isLoading={isSubmitting}
              >
                <LuCheck className="icon" />
                Approve
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
