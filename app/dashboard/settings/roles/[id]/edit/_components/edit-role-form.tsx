"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldLabel, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Permission, Role } from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { yupResolver } from "@hookform/resolvers/yup";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { LuArrowLeft, LuShield } from "react-icons/lu";
import { toast } from "sonner";
import { object, string } from "yup";

const safeClient = createSafeClient(client);

const schema = object({
  name: string().required("Role name is required").min(2).max(50),
  description: string().default(""),
});

type FormData = {
  name: string;
  description: string;
};

type EditRoleFormProps = {
  role: Role;
  permissionsGrouped: Record<string, Permission[]>;
};

export function EditRoleForm({ role, permissionsGrouped }: EditRoleFormProps) {
  const router = useRouter();
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<string[]>(
    role.rolePermissions?.map((rp) => rp.permission.id) || []
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      name: role.name,
      description: role.description || "",
    },
  });

  const togglePermission = (permissionId: string) => {
    setSelectedPermissionIds((prev) =>
      prev.includes(permissionId)
        ? prev.filter((id) => id !== permissionId)
        : [...prev, permissionId]
    );
  };

  const toggleModulePermissions = (modulePermissions: Permission[]) => {
    const modulePermissionIds = modulePermissions.map((p) => p.id);
    const allSelected = modulePermissionIds.every((id) =>
      selectedPermissionIds.includes(id)
    );

    setSelectedPermissionIds((prev) =>
      allSelected
        ? prev.filter((id) => !modulePermissionIds.includes(id))
        : [
            ...prev.filter((id) => !modulePermissionIds.includes(id)),
            ...modulePermissionIds,
          ]
    );
  };

  const selectAllPermissions = () => {
    const allIds = Object.values(permissionsGrouped)
      .flat()
      .map((p) => p.id);
    setSelectedPermissionIds(allIds);
  };

  const clearAllPermissions = () => {
    setSelectedPermissionIds([]);
  };

  const onSubmit = async (data: FormData) => {
    const { error } = await safeClient.roles.update({
      id: role.id,
      name: data.name,
      description: data.description,
      permissionIds: selectedPermissionIds,
    });

    if (error) {
      toast.error(error.message || "Failed to update role");
    } else {
      toast.success("Role updated successfully");
      router.push("/dashboard/settings/roles");
      router.refresh();
    }
  };

  const allPermissions = Object.values(permissionsGrouped).flat();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/settings/roles">
            <LuArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-medium">Edit Role: {role.name}</h1>
          <p className="text-muted-foreground">
            Update role details and permissions
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <FieldSet disabled={isSubmitting}>
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Role Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LuShield className="h-5 w-5" />
                  Role Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <FieldLabel>Role Name <span className="text-destructive">*</span></FieldLabel>
                  <Input
                    {...register("name")}
                    placeholder="e.g., Content Manager"
                    disabled={role.isSystem}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive mt-1">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <FieldLabel>Slug</FieldLabel>
                  <Input value={role.slug} disabled className="bg-muted" />
                  <p className="text-xs text-muted-foreground mt-1">
                    Slug cannot be changed
                  </p>
                </div>

                <div>
                  <FieldLabel>Description</FieldLabel>
                  <Textarea
                    {...register("description")}
                    placeholder="Role description..."
                    rows={3}
                  />
                </div>

                {role.isSystem && (
                  <div className="bg-muted p-3 rounded-lg text-sm">
                    <Badge className="mb-2">System Role</Badge>
                    <p className="text-muted-foreground">
                      This is a system role. Name cannot be changed.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Permissions */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Permissions</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={selectAllPermissions}
                    >
                      Select All
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={clearAllPermissions}
                    >
                      Clear All
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Selected: {selectedPermissionIds.length} of{" "}
                  {allPermissions.length} permissions
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-6 max-h-[600px] overflow-y-auto pr-2">
                  {Object.entries(permissionsGrouped).map(
                    ([module, permissions]) => (
                      <div
                        key={module}
                        className="border rounded-lg p-4 space-y-3"
                      >
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id={`module-${module}`}
                            checked={permissions.every((p) =>
                              selectedPermissionIds.includes(p.id)
                            )}
                            onCheckedChange={() =>
                              toggleModulePermissions(permissions)
                            }
                          />
                          <label
                            htmlFor={`module-${module}`}
                            className="font-semibold cursor-pointer"
                          >
                            {module.replace(/_/g, " ")}
                          </label>
                          <Badge variant="outline" className="ml-auto">
                            {
                              permissions.filter((p) =>
                                selectedPermissionIds.includes(p.id)
                              ).length
                            }
                            /{permissions.length}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 pl-6">
                          {permissions.map((permission) => (
                            <div
                              key={permission.id}
                              className="flex items-start gap-2"
                            >
                              <Checkbox
                                id={permission.id}
                                checked={selectedPermissionIds.includes(
                                  permission.id
                                )}
                                onCheckedChange={() =>
                                  togglePermission(permission.id)
                                }
                                className="mt-0.5"
                              />
                              <label
                                htmlFor={permission.id}
                                className="text-sm cursor-pointer leading-tight"
                              >
                                <span>{permission.name}</span>
                                {permission.description && (
                                  <span className="block text-xs text-muted-foreground">
                                    {permission.description}
                                  </span>
                                )}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-4 pt-4">
            <Button type="button" variant="outline" asChild>
              <Link href="/dashboard/settings/roles">Cancel</Link>
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Save Changes
            </Button>
          </div>
        </FieldSet>
      </form>
    </div>
  );
}
