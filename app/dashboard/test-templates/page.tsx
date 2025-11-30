import { client } from "@/lib/orpc";
import { TemplatesTable } from "./_components/templates-table";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const TestTemplatesPage = async ({
  searchParams,
}: {
  searchParams: SearchParams;
}) => {
  const params = await searchParams;
  const page = params.page ? Number(params.page) : 1;
  const limit = params.limit ? Number(params.limit) : 10;
  const search = params.search ? String(params.search) : "";

  const [testTypesWithTemplates, testTypes] = await Promise.all([
    client.testTemplates.getGrouped({
      page: String(page),
      limit: String(limit),
      search,
    }),
    client.tests.getAll({
      page: 1,
      limit: 100,
      search: search,
      isActive: "true",
    }),
  ]);

  return (
    <TemplatesTable data={testTypesWithTemplates} testTypes={testTypes.data} />
  );
};

export default TestTemplatesPage;
