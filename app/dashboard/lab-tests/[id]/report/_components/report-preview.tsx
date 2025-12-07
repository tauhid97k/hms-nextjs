"use client";

import { Button } from "@/components/ui/button";
import { PrintButton } from "@/components/ui/print-button";
import type {
  TableSection,
  TemplateContent,
  TemplateResultData,
  TextSection,
} from "@/lib/dataTypes";
import { formatDate, formatDateTime } from "@/lib/date-format";
import Link from "next/link";
import { useRef } from "react";
import { LuArrowLeft, LuPhone, LuMail, LuMapPin } from "react-icons/lu";

type TestOrder = {
  id: string;
  status: string;
  createdAt: Date | string;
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
      dateOfBirth?: Date | string | null;
      gender?: string | null;
      phone?: string | null;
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

type TestResult = {
  id: string;
  templateId: string;
  resultData: unknown;
  status: string;
  template: {
    id: string;
    name: string;
    content: TemplateContent;
  };
  initiatedByUser: { id: string; name: string };
  reviewedByUser: { id: string; name: string } | null;
  completedAt: string | Date | null;
  createdAt: string | Date;
};

type ReportPreviewProps = {
  testOrder: TestOrder;
  result: TestResult;
};

export function ReportPreview({ testOrder, result }: ReportPreviewProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const resultData = (result.resultData || {}) as TemplateResultData;

  const renderTableSection = (section: TableSection) => {
    const sectionResults = resultData[section.id] || {};

    return (
      <div key={section.id} className="mb-5">
        {section.title && (
          <h4 className="mb-2 text-sm font-semibold text-gray-800">
            {section.title}
          </h4>
        )}
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-y border-gray-400 bg-gray-50">
              {section.columns.map((col) => (
                <th
                  key={col.id}
                  className="px-3 py-2 text-left text-xs font-semibold uppercase text-gray-600"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {section.rows.map((row, idx) => (
              <tr
                key={row.id}
                className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}
              >
                {section.columns.map((col) => (
                  <td
                    key={col.id}
                    className="border-b border-gray-200 px-3 py-2"
                  >
                    {col.editable ? (
                      <span className="font-medium text-gray-900">
                        {sectionResults[row.id] || "—"}
                      </span>
                    ) : (
                      <span className="text-gray-700">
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
    );
  };

  const renderTextSection = (section: TextSection) => {
    const sectionResults = resultData[section.id] || {};
    const value = sectionResults["value"] || "";

    return (
      <div key={section.id} className="mb-5">
        <h4 className="mb-2 text-sm font-semibold text-gray-800">
          {section.label}
        </h4>
        <div className="rounded border border-gray-200 bg-gray-50 p-3">
          <p className="whitespace-pre-wrap text-sm text-gray-700">
            {value || "—"}
          </p>
        </div>
      </div>
    );
  };

  const labName = testOrder.testType.lab?.name || "Medical Laboratory";

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium">Test Report</h1>
          <p className="text-sm text-muted-foreground">
            {testOrder.testType.name} - {testOrder.appointment?.patient.name}
          </p>
        </div>
        <div className="flex gap-3">
          <Button asChild variant="outline">
            <Link href="/dashboard/lab-tests">
              <LuArrowLeft className="icon" />
              Back
            </Link>
          </Button>
          <PrintButton
            contentRef={printRef}
            documentTitle={`Lab Report - ${testOrder.appointment?.patient.name} - ${testOrder.testType.name}`}
          >
            Print Report
          </PrintButton>
        </div>
      </div>

      {/* Report Preview - A4 sized */}
      <div className="flex justify-center overflow-auto pb-8">
        <div
          ref={printRef}
          className="relative flex min-h-[297mm] w-[210mm] flex-col bg-white shadow-xl print:min-h-0 print:shadow-none"
          style={{ fontFamily: "'Segoe UI', Arial, sans-serif" }}
        >
          {/* Print-specific styles */}
          <style
            dangerouslySetInnerHTML={{
              __html: `
              @media print {
                @page {
                  size: A4;
                  margin: 15mm;
                }
                body {
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
              }
            `,
            }}
          />

          {/* Hospital Header */}
          <div className="border-b-2 border-blue-600 bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-wide">{labName}</h1>
                <p className="mt-1 text-sm text-blue-100">
                  Diagnostic & Pathology Services
                </p>
              </div>
              <div className="text-right text-xs text-blue-100">
                <div className="flex items-center justify-end gap-1">
                  <LuPhone className="size-3" />
                  <span>+1 (555) 123-4567</span>
                </div>
                <div className="mt-1 flex items-center justify-end gap-1">
                  <LuMail className="size-3" />
                  <span>lab@hospital.com</span>
                </div>
                <div className="mt-1 flex items-center justify-end gap-1">
                  <LuMapPin className="size-3" />
                  <span>123 Medical Center Dr.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Report Title */}
          <div className="border-b border-gray-200 bg-gray-50 px-8 py-3">
            <h2 className="text-center text-lg font-semibold uppercase tracking-wider text-gray-700">
              Laboratory Test Report
            </h2>
          </div>

          {/* Main Content */}
          <div className="flex-1 px-8 py-6">
            {/* Patient & Test Info */}
            <div className="mb-6 grid grid-cols-2 gap-8">
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <h3 className="mb-3 border-b border-gray-200 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Patient Information
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex">
                    <span className="w-24 text-gray-500">Name:</span>
                    <span className="font-medium text-gray-900">
                      {testOrder.appointment?.patient.name || "—"}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-24 text-gray-500">Patient ID:</span>
                    <span className="text-gray-700">
                      {testOrder.appointment?.patient.patientId || "—"}
                    </span>
                  </div>
                  {testOrder.appointment?.patient.gender && (
                    <div className="flex">
                      <span className="w-24 text-gray-500">Gender:</span>
                      <span className="capitalize text-gray-700">
                        {testOrder.appointment.patient.gender.toLowerCase()}
                      </span>
                    </div>
                  )}
                  {testOrder.appointment?.patient.dateOfBirth && (
                    <div className="flex">
                      <span className="w-24 text-gray-500">DOB:</span>
                      <span className="text-gray-700">
                        {formatDate(testOrder.appointment.patient.dateOfBirth)}
                      </span>
                    </div>
                  )}
                  {testOrder.appointment?.doctor && (
                    <div className="flex">
                      <span className="w-24 text-gray-500">Ref. Doctor:</span>
                      <span className="text-gray-700">
                        Dr. {testOrder.appointment.doctor.user.name}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <h3 className="mb-3 border-b border-gray-200 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Test Information
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex">
                    <span className="w-24 text-gray-500">Test Name:</span>
                    <span className="font-medium text-gray-900">
                      {testOrder.testType.name}
                    </span>
                  </div>
                  {testOrder.testType.code && (
                    <div className="flex">
                      <span className="w-24 text-gray-500">Test Code:</span>
                      <span className="text-gray-700">
                        {testOrder.testType.code}
                      </span>
                    </div>
                  )}
                  <div className="flex">
                    <span className="w-24 text-gray-500">Ordered:</span>
                    <span className="text-gray-700">
                      {formatDate(testOrder.createdAt)}
                    </span>
                  </div>
                  {result.completedAt && (
                    <div className="flex">
                      <span className="w-24 text-gray-500">Completed:</span>
                      <span className="text-gray-700">
                        {formatDate(result.completedAt)}
                      </span>
                    </div>
                  )}
                  <div className="flex">
                    <span className="w-24 text-gray-500">Status:</span>
                    <span className="font-medium text-green-600">
                      Completed
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Results Section */}
            <div className="mb-6">
              <h3 className="mb-4 border-b-2 border-blue-600 pb-2 text-sm font-semibold uppercase tracking-wide text-gray-700">
                Test Results
              </h3>
              {result.template.content.sections.map((section) => {
                if (section.type === "table") {
                  return renderTableSection(section as TableSection);
                } else if (section.type === "text") {
                  return renderTextSection(section as TextSection);
                }
                return null;
              })}
            </div>

            {/* Signatures */}
            <div className="mt-8 grid grid-cols-2 gap-8">
              <div className="text-center">
                <div className="mb-2 border-b border-gray-400 pb-8"></div>
                <p className="text-sm font-medium text-gray-700">
                  {result.initiatedByUser.name}
                </p>
                <p className="text-xs text-gray-500">Lab Technician</p>
              </div>
              {result.reviewedByUser && (
                <div className="text-center">
                  <div className="mb-2 border-b border-gray-400 pb-8"></div>
                  <p className="text-sm font-medium text-gray-700">
                    {result.reviewedByUser.name}
                  </p>
                  <p className="text-xs text-gray-500">Pathologist</p>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="mt-auto border-t border-gray-300 bg-gray-50 px-8 py-4">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <div>
                <p>Report ID: {result.id.slice(0, 8).toUpperCase()}</p>
              </div>
              <div className="text-center">
                <p className="font-medium text-gray-600">
                  This is a computer-generated report
                </p>
              </div>
              <div className="text-right">
                <p>Generated: {formatDateTime(new Date())}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
