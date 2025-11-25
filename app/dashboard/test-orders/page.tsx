import { Button } from "@/components/ui/button";
import { client } from "@/lib/orpc";
import Link from "next/link";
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

  const testOrders = await client.testOrders.getAll({
    page,
    limit,
    search,
    status,
  });

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium">Test Orders</h1>
        <Button asChild>
          <Link href={"/dashboard/test-orders/create" as "/dashboard/tests"}>
            Create Order
          </Link>
        </Button>
      </div>

      <TestOrdersTable initialData={testOrders} />
    </>
  );
}
