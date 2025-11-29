import { client } from "@/lib/orpc";
import { LabTestsTable } from "./_components/lab-tests-table";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function LabTestsPage(props: {
  searchParams: SearchParams;
}) {
  const searchParams = await props.searchParams;
  const page = searchParams.page ? String(searchParams.page) : "1";
  const limit = searchParams.limit ? String(searchParams.limit) : "10";
  const search = searchParams.search ? String(searchParams.search) : undefined;
  const status = searchParams.status ? String(searchParams.status) : undefined;
  const labId = searchParams.labId ? String(searchParams.labId) : undefined;

  const [testOrders, labs] = await Promise.all([
    client.testOrders.getAll({
      page,
      limit,
      search,
      status,
      labId,
    }),
    client.labs.getAll({ page: 1, limit: 100 }),
  ]);

  return <LabTestsTable initialData={testOrders} labs={labs.data} />;
}
