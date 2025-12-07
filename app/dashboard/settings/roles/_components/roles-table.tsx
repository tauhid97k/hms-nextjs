"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import type { Role } from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  LuEllipsisVertical,
  LuPencil,
  LuShield,
  LuShieldCheck,
  LuTrash2,
  LuUsers,
} from "react-icons/lu";
import { toast } from "sonner";
import { CreateRoleDialog } from "./create-role-dialog";

const safeClient = createSafeClient(client);

type RolesTableProps = {
  initialRoles: Role[];
};

export function RolesTable({ initialRoles }: RolesTableProps) {
  const router = useRouter();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [deletingRole, setDeletingRole] = useState<Role | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!deletingRole) return;

    setIsDeleting(true);
    const { error } = await safeClient.roles.delete(deletingRole.id);

    if (error) {
      toast.error(error.message || "Failed to delete role");
    } else {
      toast.success("Role deleted successfully");
      setDeletingRole(null);
      router.refresh();
    }
    setIsDeleting(false);
  };

  const columns: ColumnDef<Role>[] = [
    {
      accessorKey: "name",
      header: "Role",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {row.original.isSystem ? (
            <LuShieldCheck className="h-4 w-4 text-primary" />
          ) : (
            <LuShield className="h-4 w-4 text-muted-foreground" />
          )}
          <div>
            <div className="font-medium">{row.original.name}</div>
            <div className="text-xs text-muted-foreground">
              {row.original.slug}
            </div>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => (
        <div className="max-w-[250px] truncate">
          {row.original.description || (
            <span className="text-muted-foreground">No description</span>
          )}
        </div>
      ),
    },
    {
      accessorKey: "rolePermissions",
      header: "Permissions",
      cell: ({ row }) => (
        <Badge variant="secondary">
          {row.original.rolePermissions?.length || 0} permissions
        </Badge>
      ),
    },
    {
      accessorKey: "_count",
      header: "Users",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <LuUsers className="h-4 w-4 text-muted-foreground" />
          <span>{row.original._count?.userRoles || 0}</span>
        </div>
      ),
    },
    {
      accessorKey: "isSystem",
      header: "Type",
      cell: ({ row }) =>
        row.original.isSystem ? (
          <Badge>System</Badge>
        ) : (
          <Badge variant="outline">Custom</Badge>
        ),
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const role = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <LuEllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/settings/roles/${role.id}/edit`}>
                  <LuPencil />
                  Edit Permissions
                </Link>
              </DropdownMenuItem>
              {!role.isSystem && (
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setDeletingRole(role)}
                  disabled={(role._count?.userRoles || 0) > 0}
                >
                  <LuTrash2 />
                  Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-medium">Roles & Permissions</h1>
        <Button onClick={() => setIsCreateDialogOpen(true)}>Add Role</Button>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <DataTable columns={columns} data={initialRoles} />
      </div>

      {/* Dialogs */}
      <CreateRoleDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />

      <AlertDialog
        open={!!deletingRole}
        onOpenChange={(open) => !open && setDeletingRole(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the role &quot;{deletingRole?.name}
              &quot;. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deletingRole && (deletingRole._count?.userRoles || 0) > 0 && (
            <div className="bg-destructive/10 text-destructive p-3 rounded-lg text-sm">
              This role has {deletingRole._count?.userRoles} users assigned.
              Please reassign them before deleting.
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              isLoading={isDeleting}
              disabled={(deletingRole?._count?.userRoles || 0) > 0}
              className={buttonVariants({ variant: "destructive" })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
