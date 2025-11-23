import { client } from "@/lib/orpc";
import { notFound } from "next/navigation";
import { DoctorProfile } from "./_components/doctor-profile";

export default async function DoctorProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Fetch doctor details
  const doctor = await client.doctors.getOne(id);

  if (!doctor) {
    notFound();
  }

  // Fetch recent appointments for this doctor
  const appointmentsData = await client.appointments.getAll({
    page: 1,
    limit: 10,
    doctorId: id,
  });

  return (
    <DoctorProfile doctor={doctor} recentAppointments={appointmentsData.data} />
  );
}
