import { CreatePatientForm } from "../_components/create-patient-form";

export default function NewPatientPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium">Register New Patient</h1>
        <p className="text-sm text-muted-foreground">
          Fill in the patient information. Required fields are marked with *.
        </p>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <CreatePatientForm />
      </div>
    </div>
  );
}
