import { client } from "@/lib/orpc";
import { LabReviewsTable } from "./_components/lab-reviews-table";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function LabReviewsPage(props: {
  searchParams: SearchParams;
}) {
  const searchParams = await props.searchParams;
  const page = searchParams.page ? String(searchParams.page) : "1";
  const limit = searchParams.limit ? String(searchParams.limit) : "10";
  const search = searchParams.search ? String(searchParams.search) : undefined;
  const labId = searchParams.labId ? String(searchParams.labId) : undefined;

  const [results, labs] = await Promise.all([
    client.testResults.getForReview({
      page,
      limit,
      search,
      labId,
    }),
    client.labs.getAll({ page: 1, limit: 100 }),
  ]);

  return <LabReviewsTable initialData={results} labs={labs.data} />;
}
