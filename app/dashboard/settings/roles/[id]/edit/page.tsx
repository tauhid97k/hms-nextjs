import { client } from "@/lib/orpc";
import { notFound } from "next/navigation";
import { EditRoleForm } from "./_components/edit-role-form";

type Params = Promise<{ id: string }>;

export default async function EditRolePage({ params }: { params: Params }) {
  const { id } = await params;
  const role = await client.roles.getOne(id);
  const permissionsGrouped = await client.permissions.getAll();

  if (!role) {
    notFound();
  }

  return (
    <EditRoleForm role={role} permissionsGrouped={permissionsGrouped} />
  );
}
