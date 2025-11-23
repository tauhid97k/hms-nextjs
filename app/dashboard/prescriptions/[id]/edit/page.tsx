import { notFound } from "next/navigation";
import { client } from "@/lib/orpc";
import { UpdatePrescriptionForm } from "../../_components/update-prescription-form";

type EditPrescriptionPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditPrescriptionPage({
  params,
}: EditPrescriptionPageProps) {
  const { id } = await params;

  const [prescription, medicines, instructions, testTypes] = await Promise.all([
    client.prescriptions.getOne(id),
    client.medicines.getAll({ page: 1, limit: 1000 }),
    client.medicineInstructions.getAll({ page: 1, limit: 1000 }),
    client.tests.getAll({
      page: 1,
      limit: 1000,
      labId: undefined,
      isActive: "all",
      search: "",
    }),
  ]);

  if (!prescription) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium">Edit Prescription</h1>
        <p className="text-sm text-muted-foreground">
          Update prescription for {prescription.appointment.patient.name}
        </p>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <UpdatePrescriptionForm
          prescription={prescription}
          medicines={medicines.data}
          instructions={instructions.data}
          testTypes={testTypes.data}
        />
      </div>
    </div>
  );
}
