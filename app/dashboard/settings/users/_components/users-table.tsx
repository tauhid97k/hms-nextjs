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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Input } from "@/components/ui/input";
import type { Role, UserWithRoles } from "@/lib/dataTypes";
import { formatDateTime } from "@/lib/date-format";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { ColumnDef } from "@tanstack/react-table";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  LuBan,
  LuCircleCheck,
  LuEllipsisVertical,
  LuShield,
  LuUserCheck,
} from "react-icons/lu";
import { toast } from "sonner";
import { useDebounceCallback } from "usehooks-ts";
import { EditUserRolesDialog } from "./edit-user-roles-dialog";

const safeClient = createSafeClient(client);

type UsersTableProps = {
  initialUsers: UserWithRoles[];
  roles: Role[];
};

export function UsersTable({ initialUsers, roles }: UsersTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isEditRolesDialogOpen, setIsEditRolesDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithRoles | null>(null);
  const [togglingUser, setTogglingUser] = useState<UserWithRoles | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || ""
  );

  const handleSearchDebounced = useDebounceCallback((value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set("search", value);
    } else {
      params.delete("search");
    }
    router.push(`?${params.toString()}`, { scroll: false });
  }, 500);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    handleSearchDebounced(value);
  };

  const handleToggleStatus = async () => {
    if (!togglingUser) return;

    setIsToggling(true);
    const newStatus = togglingUser.isActive ? "false" : "true";
    const { error } = await safeClient.adminUsers.toggleStatus({
      id: togglingUser.id,
      isActive: newStatus,
    });

    if (error) {
      toast.error(error.message || "Failed to update user status");
    } else {
      toast.success(
        newStatus === "true"
          ? "User activated successfully"
          : "User deactivated successfully"
      );
      setTogglingUser(null);
      router.refresh();
    }
    setIsToggling(false);
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const columns: ColumnDef<UserWithRoles>[] = [
    {
      accessorKey: "name",
      header: "User",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={row.original.avatar || undefined} />
            <AvatarFallback>{getInitials(row.original.name)}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium">{row.original.name}</div>
            {row.original.phone && (
              <div className="text-xs text-muted-foreground">
                {row.original.phone}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
    },
    {
      accessorKey: "userRoles",
      header: "Roles",
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.original.userRoles.length > 0 ? (
            row.original.userRoles.map((ur) => (
              <Badge
                key={ur.id}
                variant={
                  ur.role.slug === "super" || ur.role.slug === "admin"
                    ? "default"
                    : "secondary"
                }
              >
                {ur.role.name}
              </Badge>
            ))
          ) : (
            <Badge variant="outline">No roles</Badge>
          )}
        </div>
      ),
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }) =>
        row.original.isActive ? (
          <Badge variant="outline" className="text-green-600 border-green-600">
            <LuCircleCheck className="mr-1 h-3 w-3" />
            Active
          </Badge>
        ) : (
          <Badge variant="outline" className="text-red-600 border-red-600">
            <LuBan className="mr-1 h-3 w-3" />
            Inactive
          </Badge>
        ),
    },
    {
      accessorKey: "createdAt",
      header: "Joined",
      cell: ({ row }) => (
        <div className="text-sm text-muted-foreground">
          {formatDateTime(row.original.createdAt)}
        </div>
      ),
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const user = row.original;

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
              <DropdownMenuItem
                onClick={() => {
                  setEditingUser(user);
                  setIsEditRolesDialogOpen(true);
                }}
              >
                <LuShield />
                Edit Roles
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setTogglingUser(user)}
                className={user.isActive ? "text-destructive" : "text-green-600"}
              >
                {user.isActive ? (
                  <>
                    <LuBan />
                    Deactivate
                  </>
                ) : (
                  <>
                    <LuUserCheck />
                    Activate
                  </>
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-medium">Users Management</h1>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <div className="flex items-center justify-between gap-4 pb-6">
          <Input
            type="search"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="max-w-xs"
          />
        </div>
        <DataTable columns={columns} data={initialUsers} />
      </div>

      {/* Dialogs */}
      <EditUserRolesDialog
        user={editingUser}
        roles={roles}
        open={isEditRolesDialogOpen}
        onOpenChange={(open) => {
          setIsEditRolesDialogOpen(open);
          if (!open) setEditingUser(null);
        }}
      />

      <AlertDialog
        open={!!togglingUser}
        onOpenChange={(open) => !open && setTogglingUser(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {togglingUser?.isActive ? "Deactivate" : "Activate"} User
            </AlertDialogTitle>
            <AlertDialogDescription>
              {togglingUser?.isActive
                ? `Are you sure you want to deactivate ${togglingUser?.name}? They will no longer be able to access the system.`
                : `Are you sure you want to activate ${togglingUser?.name}? They will be able to access the system again.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleStatus}
              isLoading={isToggling}
              className={buttonVariants({
                variant: togglingUser?.isActive ? "destructive" : "default",
              })}
            >
              {togglingUser?.isActive ? "Deactivate" : "Activate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
