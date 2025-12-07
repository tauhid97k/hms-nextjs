"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldLabel, FieldSet } from "@/components/ui/field";
import type { Role, UserWithRoles } from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

type EditUserRolesDialogProps = {
  user: UserWithRoles | null;
  roles: Role[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function EditUserRolesDialog({
  user,
  roles,
  open,
  onOpenChange,
}: EditUserRolesDialogProps) {
  const router = useRouter();
  // Derive initial state from user prop
  const initialRoleIds = user?.userRoles.map((ur) => ur.role.id) || [];
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>(initialRoleIds);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset when dialog opens with new user
  const userKey = user?.id || "";
  useEffect(() => {
    if (user) {
      setSelectedRoleIds(user.userRoles.map((ur) => ur.role.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userKey]);

  const toggleRole = (roleId: string) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId)
        ? prev.filter((id) => id !== roleId)
        : [...prev, roleId]
    );
  };

  const handleSubmit = async () => {
    if (!user) return;

    setIsSubmitting(true);
    const { error } = await safeClient.adminUsers.updateRoles({
      id: user.id,
      roleIds: selectedRoleIds,
    });

    if (error) {
      toast.error(error.message || "Failed to update user roles");
    } else {
      toast.success("User roles updated successfully");
      handleClose();
      router.refresh();
    }
    setIsSubmitting(false);
  };

  const handleClose = () => {
    setSelectedRoleIds([]);
    onOpenChange(false);
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit User Roles</DialogTitle>
          <DialogDescription>
            Assign roles to {user?.name}
          </DialogDescription>
        </DialogHeader>

        <FieldSet disabled={isSubmitting}>
          <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
            <Avatar>
              <AvatarImage src={user?.avatar || undefined} />
              <AvatarFallback>
                {user ? getInitials(user.name) : ""}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium">{user?.name}</div>
              <div className="text-sm text-muted-foreground">{user?.email}</div>
            </div>
          </div>

          <div>
            <FieldLabel>Roles</FieldLabel>
            <div className="border rounded-lg p-4 space-y-3">
              {roles.map((role) => (
                <div key={role.id} className="flex items-center gap-3">
                  <Checkbox
                    id={`role-${role.id}`}
                    checked={selectedRoleIds.includes(role.id)}
                    onCheckedChange={() => toggleRole(role.id)}
                  />
                  <label
                    htmlFor={`role-${role.id}`}
                    className="flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{role.name}</span>
                      {role.isSystem && (
                        <Badge variant="outline" className="text-xs">
                          System
                        </Badge>
                      )}
                    </div>
                    {role.description && (
                      <p className="text-xs text-muted-foreground">
                        {role.description}
                      </p>
                    )}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              isLoading={isSubmitting}
            >
              Save Roles
            </Button>
          </DialogFooter>
        </FieldSet>
      </DialogContent>
    </Dialog>
  );
}
