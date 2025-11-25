import { client } from "@/lib/orpc";
import { NewAppointmentForm } from "../_components/new-appointment-form";

export default async function NewAppointmentPage() {
  const [patientsData, doctorsData] = await Promise.all([
    client.patients.getAll({
      page: 1,
      limit: 100,
      isActive: "true",
    }),
    client.doctors.getAll({
      page: 1,
      limit: 100,
      isAvailable: "true",
      search: "",
      departmentId: "",
      specializationId: "",
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium">New Appointment</h1>
        <p className="text-sm text-muted-foreground">
          Register a patient appointment and assign to a doctor. A bill will be
          automatically generated.
        </p>
      </div>

      <NewAppointmentForm
        patients={patientsData.data}
        doctors={doctorsData.data}
      />
    </div>
  );
}
