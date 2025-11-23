import { PrescriptionForm } from "@/app/dashboard/appointments/_components/prescription-form";
import { PrescriptionPatientCard } from "@/app/dashboard/appointments/_components/prescription-patient-card";
import type {
  AppointmentForPrescription,
  Medicine,
  MedicineInstruction,
  TestType,
} from "@/lib/dataTypes";

type NewPrescriptionFormProps = {
  appointment: AppointmentForPrescription;
  medicines: Medicine[];
  instructions: MedicineInstruction[];
  testTypes: TestType[];
};

export function NewPrescriptionForm({
  appointment,
  medicines,
  instructions,
  testTypes,
}: NewPrescriptionFormProps) {
  // Extract doctorId from appointment
  const doctorId = appointment.doctor.id;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium">Create Prescription</h1>
        <p className="text-sm text-muted-foreground">
          Add medicines and instructions for the patient
        </p>
      </div>

      <div className="space-y-6 rounded-xl border bg-card p-6">
        {/* Patient Info Card */}
        <PrescriptionPatientCard appointment={appointment} />

        {/* Prescription Form */}
        <PrescriptionForm
          appointmentId={appointment.id}
          doctorId={doctorId}
          medicines={medicines}
          instructions={instructions}
          testTypes={testTypes}
        />
      </div>
    </div>
  );
}
