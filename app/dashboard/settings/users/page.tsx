import { client } from "@/lib/orpc";
import { UsersTable } from "./_components/users-table";

export default async function UsersPage() {
  const users = await client.adminUsers.getAll({});
  const roles = await client.roles.getAll();

  return <UsersTable initialUsers={users} roles={roles} />;
}
