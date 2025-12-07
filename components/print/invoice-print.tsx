"use client";

import { formatDate, formatDateTime } from "@/lib/date-format";
import { forwardRef } from "react";
import { LuMail, LuMapPin, LuPhone } from "react-icons/lu";

type BillItem = {
  id: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  total: number;
};

type Payment = {
  id: string;
  amount: number;
  paymentMethod: string;
  paymentDate: Date | string;
};

export type InvoiceData = {
  billNumber: string;
  billingDate: Date | string;
  status: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  discount?: number;
  billItems: BillItem[];
  payments?: Payment[];
  patient?: {
    name: string;
    patientId: string;
    phone?: string | null;
  };
  doctor?: {
    name: string;
  } | null;
  billableType?: string;
  referenceNumber?: string;
};

type InvoicePrintProps = {
  data: InvoiceData;
  hospitalName?: string;
};

export const InvoicePrint = forwardRef<HTMLDivElement, InvoicePrintProps>(
  function InvoicePrint({ data, hospitalName = "Medical Center" }, ref) {
    const capitalizeFirst = (str: string) => {
      if (!str) return "";
      return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    };

    return (
      <div
        ref={ref}
        className="relative flex min-h-[297mm] w-[210mm] flex-col bg-white"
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

        {/* Header */}
        <div className="border-b-2 border-emerald-600 bg-gradient-to-r from-emerald-600 to-emerald-700 px-8 py-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-wide">{hospitalName}</h1>
              <p className="mt-1 text-sm text-emerald-100">
                Healthcare & Diagnostic Services
              </p>
            </div>
            <div className="text-right text-xs text-emerald-100">
              <div className="flex items-center justify-end gap-1">
                <LuPhone className="size-3" />
                <span>+1 (555) 123-4567</span>
              </div>
              <div className="mt-1 flex items-center justify-end gap-1">
                <LuMail className="size-3" />
                <span>billing@hospital.com</span>
              </div>
              <div className="mt-1 flex items-center justify-end gap-1">
                <LuMapPin className="size-3" />
                <span>123 Medical Center Dr.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Invoice Title */}
        <div className="border-b border-gray-200 bg-gray-50 px-8 py-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold uppercase tracking-wider text-gray-700">
              Invoice / Bill
            </h2>
            <div className="text-right">
              <p className="text-sm text-gray-500">Invoice No.</p>
              <p className="font-mono text-lg font-bold text-gray-800">
                {data.billNumber}
              </p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 px-8 py-6">
          {/* Patient & Bill Info */}
          <div className="mb-6 grid grid-cols-2 gap-8">
            {/* Bill To */}
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h3 className="mb-3 border-b border-gray-200 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                Bill To
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex">
                  <span className="w-20 text-gray-500">Name:</span>
                  <span className="font-medium text-gray-900">
                    {data.patient?.name || "—"}
                  </span>
                </div>
                <div className="flex">
                  <span className="w-20 text-gray-500">Patient ID:</span>
                  <span className="text-gray-700">
                    {data.patient?.patientId || "—"}
                  </span>
                </div>
                {data.patient?.phone && (
                  <div className="flex">
                    <span className="w-20 text-gray-500">Phone:</span>
                    <span className="text-gray-700">{data.patient.phone}</span>
                  </div>
                )}
                {data.doctor && (
                  <div className="flex">
                    <span className="w-20 text-gray-500">Doctor:</span>
                    <span className="text-gray-700">Dr. {data.doctor.name}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Invoice Details */}
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h3 className="mb-3 border-b border-gray-200 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                Invoice Details
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex">
                  <span className="w-20 text-gray-500">Date:</span>
                  <span className="text-gray-700">
                    {formatDate(data.billingDate)}
                  </span>
                </div>
                {data.billableType && (
                  <div className="flex">
                    <span className="w-20 text-gray-500">Type:</span>
                    <span className="text-gray-700">
                      {capitalizeFirst(data.billableType)}
                    </span>
                  </div>
                )}
                {data.referenceNumber && (
                  <div className="flex">
                    <span className="w-20 text-gray-500">Reference:</span>
                    <span className="font-mono text-xs text-gray-700">
                      {data.referenceNumber}
                    </span>
                  </div>
                )}
                <div className="flex">
                  <span className="w-20 text-gray-500">Status:</span>
                  <span
                    className={`font-medium ${
                      data.status === "PAID"
                        ? "text-green-600"
                        : data.status === "PARTIAL"
                          ? "text-amber-600"
                          : "text-red-600"
                    }`}
                  >
                    {data.status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="mb-6">
            <h3 className="mb-3 border-b-2 border-emerald-600 pb-2 text-sm font-semibold uppercase tracking-wide text-gray-700">
              Bill Items
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-gray-300 bg-gray-100">
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">
                    #
                  </th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">
                    Description
                  </th>
                  <th className="px-3 py-2 text-center font-semibold text-gray-700">
                    Qty
                  </th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700">
                    Unit Price
                  </th>
                  <th className="px-3 py-2 text-right font-semibold text-gray-700">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.billItems.map((item, idx) => (
                  <tr
                    key={item.id}
                    className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}
                  >
                    <td className="border-b border-gray-200 px-3 py-2 text-gray-500">
                      {idx + 1}
                    </td>
                    <td className="border-b border-gray-200 px-3 py-2 text-gray-800">
                      {item.itemName}
                    </td>
                    <td className="border-b border-gray-200 px-3 py-2 text-center text-gray-700">
                      {item.quantity}
                    </td>
                    <td className="border-b border-gray-200 px-3 py-2 text-right text-gray-700">
                      ৳{item.unitPrice.toFixed(2)}
                    </td>
                    <td className="border-b border-gray-200 px-3 py-2 text-right font-medium text-gray-800">
                      ৳{item.total.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="mb-6 flex justify-end">
            <div className="w-72 rounded-lg border border-gray-200 bg-gray-50 p-4">
              {data.discount && data.discount > 0 && (
                <>
                  <div className="flex justify-between border-b border-gray-200 py-2 text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="text-gray-800">
                      ৳{(data.totalAmount + data.discount).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-gray-200 py-2 text-sm">
                    <span className="text-gray-600">Discount:</span>
                    <span className="text-red-600">
                      -৳{data.discount.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between border-b border-gray-200 py-2 text-sm">
                <span className="font-semibold text-gray-700">Total:</span>
                <span className="font-bold text-gray-900">
                  ৳{data.totalAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between border-b border-gray-200 py-2 text-sm">
                <span className="text-gray-600">Paid:</span>
                <span className="font-medium text-green-600">
                  ৳{data.paidAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="font-semibold text-gray-700">Due:</span>
                <span
                  className={`text-lg font-bold ${
                    data.dueAmount > 0 ? "text-red-600" : "text-green-600"
                  }`}
                >
                  ৳{data.dueAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment History */}
          {data.payments && data.payments.length > 0 && (
            <div className="mb-6">
              <h3 className="mb-3 text-sm font-semibold text-gray-700">
                Payment History
              </h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-gray-300 bg-gray-100">
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">
                      Date
                    </th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-700">
                      Method
                    </th>
                    <th className="px-3 py-2 text-right font-semibold text-gray-700">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.payments.map((payment) => (
                    <tr key={payment.id} className="bg-white">
                      <td className="border-b border-gray-200 px-3 py-2 text-gray-700">
                        {formatDate(payment.paymentDate)}
                      </td>
                      <td className="border-b border-gray-200 px-3 py-2 text-gray-700">
                        {payment.paymentMethod}
                      </td>
                      <td className="border-b border-gray-200 px-3 py-2 text-right font-medium text-green-600">
                        ৳{payment.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Paid Stamp */}
          {data.status === "PAID" && (
            <div className="flex justify-center">
              <div className="rotate-[-15deg] rounded-lg border-4 border-green-600 px-8 py-2 text-center">
                <p className="text-3xl font-bold uppercase tracking-widest text-green-600">
                  PAID
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-auto border-t border-gray-300 bg-gray-50 px-8 py-4">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div>
              <p>Invoice: {data.billNumber}</p>
            </div>
            <div className="text-center">
              <p className="font-medium text-gray-600">
                Thank you for choosing our services
              </p>
            </div>
            <div className="text-right">
              <p>Printed: {formatDateTime(new Date())}</p>
            </div>
          </div>
        </div>
      </div>
    );
  },
);
