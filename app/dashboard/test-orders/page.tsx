import { client } from "@/lib/orpc";
import { TestOrdersTable } from "./_components/test-orders-table";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function TestOrdersPage(props: {
  searchParams: SearchParams;
}) {
  const searchParams = await props.searchParams;
  const page = searchParams.page ? String(searchParams.page) : "1";
  const limit = searchParams.limit ? String(searchParams.limit) : "10";
  const search = searchParams.search ? String(searchParams.search) : undefined;
  const status = searchParams.status ? String(searchParams.status) : undefined;

  const [testOrders, paymentMethods] = await Promise.all([
    client.testOrders.getGroupedByPrescription({
      page,
      limit,
      search,
      status,
    }),
    client.paymentMethods.getAll(),
  ]);

  return (
    <TestOrdersTable initialData={testOrders} paymentMethods={paymentMethods} />
  );
}
