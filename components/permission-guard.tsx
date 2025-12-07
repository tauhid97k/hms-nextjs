"use client";

import { usePermissions } from "@/hooks/use-permissions";
import { Loader2 } from "lucide-react";
import { ReactNode } from "react";

interface PermissionGuardProps {
  /**
   * Required permissions (ALL must be present)
   */
  permissions?: string[];
  /**
   * Alternative permissions (ANY can be present)
   */
  anyPermissions?: string[];
  /**
   * Content to render if user has permission
   */
  children: ReactNode;
  /**
   * Content to render if user doesn't have permission
   */
  fallback?: ReactNode;
  /**
   * Show loading state while checking permissions
   */
  showLoading?: boolean;
  /**
   * Custom loading component
   */
  loadingComponent?: ReactNode;
}

/**
 * Component that conditionally renders children based on user permissions
 *
 * @example
 * ```tsx
 * // Require ALL permissions
 * <PermissionGuard permissions={["patient:create", "patient:update"]}>
 *   <CreatePatientButton />
 * </PermissionGuard>
 *
 * // Require ANY permission
 * <PermissionGuard anyPermissions={["patient:create", "patient:update"]}>
 *   <PatientActions />
 * </PermissionGuard>
 *
 * // With fallback
 * <PermissionGuard
 *   permissions={["admin:access"]}
 *   fallback={<p>You don't have access</p>}
 * >
 *   <AdminPanel />
 * </PermissionGuard>
 * ```
 */
export function PermissionGuard({
  permissions = [],
  anyPermissions = [],
  children,
  fallback = null,
  showLoading = false,
  loadingComponent,
}: PermissionGuardProps) {
  const { hasPermission, hasAnyPermission, isLoading } = usePermissions();

  if (isLoading && showLoading) {
    return (
      loadingComponent || (
        <div className="flex items-center justify-center p-4">
          <Loader2 className="h-4 w-4 animate-spin" />
        </div>
      )
    );
  }

  // Check ALL permissions if specified
  if (permissions.length > 0 && !hasPermission(permissions)) {
    return <>{fallback}</>;
  }

  // Check ANY permissions if specified
  if (anyPermissions.length > 0 && !hasAnyPermission(anyPermissions)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Higher-order component for permission-based rendering
 *
 * @example
 * ```tsx
 * const ProtectedButton = withPermission(["patient:create"])(CreateButton);
 * ```
 */
export function withPermission<P extends object>(permissions: string[]) {
  return function WithPermissionComponent(
    WrappedComponent: React.ComponentType<P>
  ) {
    return function PermissionWrapper(props: P) {
      return (
        <PermissionGuard permissions={permissions}>
          <WrappedComponent {...props} />
        </PermissionGuard>
      );
    };
  };
}

/**
 * Hook-based permission check for conditional logic
 *
 * @example
 * ```tsx
 * const canCreate = useCanAccess(["patient:create"]);
 * if (canCreate) {
 *   // do something
 * }
 * ```
 */
export function useCanAccess(permissions: string[]): boolean {
  const { hasPermission, isLoading } = usePermissions();
  if (isLoading) return false;
  return hasPermission(permissions);
}

/**
 * Hook-based permission check for any permission
 */
export function useCanAccessAny(permissions: string[]): boolean {
  const { hasAnyPermission, isLoading } = usePermissions();
  if (isLoading) return false;
  return hasAnyPermission(permissions);
}
