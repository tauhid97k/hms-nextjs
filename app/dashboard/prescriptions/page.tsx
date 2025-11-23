import { client } from "@/lib/orpc";
import PrescriptionsTable from "./_components/prescriptions-table";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function PrescriptionsPage(props: {
  searchParams: SearchParams;
}) {
  const searchParams = await props.searchParams;
  const page = searchParams.page ? Number(searchParams.page) : 1;
  const limit = searchParams.limit ? Number(searchParams.limit) : 10;
  const search = searchParams.search ? String(searchParams.search) : "";
  const doctorId = searchParams.doctorId ? String(searchParams.doctorId) : "";

  const [prescriptions, doctors] = await Promise.all([
    client.prescriptions.getAll({
      page,
      limit,
      search,
      doctorId,
    }),
    client.doctors.getAll(),
  ]);

  return (
    <PrescriptionsTable
      prescriptions={prescriptions}
      doctors={doctors.data}
    />
  );
}
