"use client";

import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useEffect, useState } from "react";

const safeClient = createSafeClient(client);

/**
 * Hook to get and check user permissions
 *
 * @example
 * ```tsx
 * const { hasPermission, hasAnyPermission, isLoading } = usePermissions();
 *
 * if (hasPermission(["patient:create"])) {
 *   // Show create button
 * }
 * ```
 */
export function usePermissions() {
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchPermissions = async () => {
      setIsLoading(true);
      const result = await safeClient.permissions.getMyPermissions();
      if (result.isSuccess) {
        setPermissions(result.data);
      } else {
        setError(
          new Error(result.error.message || "Failed to fetch permissions"),
        );
      }
      setIsLoading(false);
    };

    fetchPermissions();
  }, []);

  /**
   * Check if user has ALL specified permissions
   * @param required - Array of permission slugs
   * @returns boolean
   */
  const hasPermission = (required: string[]): boolean => {
    if (permissions.length === 0) return false;
    if (required.length === 0) return true;
    return required.every((perm) => permissions.includes(perm));
  };

  /**
   * Check if user has ANY of the specified permissions
   * @param required - Array of permission slugs
   * @returns boolean
   */
  const hasAnyPermission = (required: string[]): boolean => {
    if (permissions.length === 0) return false;
    if (required.length === 0) return true;
    return required.some((perm) => permissions.includes(perm));
  };

  /**
   * Check if user is super admin or admin
   * @returns boolean
   */
  const isAdmin = (): boolean => {
    if (permissions.length === 0) return false;
    // Admins have all permissions, so check for a unique admin permission
    return permissions.includes("user:impersonate") || permissions.length > 50;
  };

  return {
    permissions,
    isLoading,
    error,
    hasPermission,
    hasAnyPermission,
    isAdmin,
  };
}

/**
 * Type for permission check
 */
export type PermissionCheck = {
  permissions: string[];
  hasPermission: (required: string[]) => boolean;
  hasAnyPermission: (required: string[]) => boolean;
  isAdmin: () => boolean;
  isLoading: boolean;
};
