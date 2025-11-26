"use client";

import { PatientInvoiceModal } from "@/components/composables/patient-invoice-modal";
import type { PaymentMethod } from "@/lib/dataTypes";

type AppointmentInvoiceModalProps = {
  appointmentId: string;
  paymentMethods: PaymentMethod[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function InvoiceModal({
  appointmentId,
  paymentMethods,
  open,
  onOpenChange,
}: AppointmentInvoiceModalProps) {
  return (
    <PatientInvoiceModal
      billableType="APPOINTMENT"
      billableId={appointmentId}
      paymentMethods={paymentMethods}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}
