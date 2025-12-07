import { client } from "@/lib/orpc";
import CategoriesTable from "./categories-table";

const CategoriesPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; limit?: string; search?: string }>;
}) => {
  const { page, limit, search } = await searchParams;

  const categories = await client.categories.getAll({
    page: page ? Number(page) : 1,
    limit: limit ? Number(limit) : 10,
    search: search ? String(search) : undefined,
  });

  return <CategoriesTable categories={categories} />;
};

export default CategoriesPage;
