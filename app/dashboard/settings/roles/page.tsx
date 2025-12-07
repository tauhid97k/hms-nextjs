import { client } from "@/lib/orpc";
import { RolesTable } from "./_components/roles-table";

export default async function RolesPage() {
  const roles = await client.roles.getAll();

  return <RolesTable initialRoles={roles} />;
}
