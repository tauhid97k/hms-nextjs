import prisma from "@/lib/prisma";

/**
 * Dynamic Permission Service
 *
 * This service provides runtime permission checking based on database-stored roles and permissions.
 * It integrates with Better Auth's role system and the database permission tables.
 */

export interface Permission {
  id: string;
  name: string;
  slug: string;
  module: string;
  description: string | null;
}

export interface Role {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
  isActive: boolean;
}

/**
 * Check if a user has ALL specified permissions
 * @param userId - The user ID to check
 * @param permissions - Array of permission slugs (e.g., ["patient:create", "patient:list"])
 * @returns Promise<boolean> - True if user has ALL specified permissions
 *
 * @example
 * ```ts
 * const canCreate = await hasPermission(userId, ["patient:create"]);
 * const canManage = await hasPermission(userId, ["patient:create", "patient:update"]);
 * ```
 */
export async function hasPermission(
  userId: string,
  permissions: string[],
): Promise<boolean> {
  try {
    if (permissions.length === 0) return true;

    // Get user's roles
    const userRoles = await prisma.user_roles.findMany({
      where: { userId },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    if (userRoles.length === 0) {
      return false;
    }

    // Check if any role is super or admin (bypass all checks)
    const isSuperOrAdmin = userRoles.some(
      (ur) => ur.role.slug === "super" || ur.role.slug === "admin",
    );

    if (isSuperOrAdmin) {
      return true;
    }

    // Collect all permission slugs from user's roles
    const userPermissions = new Set<string>();
    for (const userRole of userRoles) {
      for (const rp of userRole.role.rolePermissions) {
        userPermissions.add(rp.permission.slug);
      }
    }

    // Check if user has ALL required permissions
    return permissions.every((perm) => userPermissions.has(perm));
  } catch (error) {
    console.error("Error checking permissions:", error);
    return false;
  }
}

/**
 * Check if a user has ANY of the specified permissions (OR logic)
 * @param userId - The user ID to check
 * @param permissions - Array of permission slugs
 * @returns Promise<boolean> - True if user has ANY of the specified permissions
 */
export async function hasAnyPermission(
  userId: string,
  permissions: string[],
): Promise<boolean> {
  try {
    if (permissions.length === 0) return true;

    // Get user's roles
    const userRoles = await prisma.user_roles.findMany({
      where: { userId },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    if (userRoles.length === 0) {
      return false;
    }

    // Check if any role is super or admin (bypass all checks)
    const isSuperOrAdmin = userRoles.some(
      (ur) => ur.role.slug === "super" || ur.role.slug === "admin",
    );

    if (isSuperOrAdmin) {
      return true;
    }

    // Collect all permission slugs from user's roles
    const userPermissions = new Set<string>();
    for (const userRole of userRoles) {
      for (const rp of userRole.role.rolePermissions) {
        userPermissions.add(rp.permission.slug);
      }
    }

    // Check if user has ANY of the required permissions
    return permissions.some((perm) => userPermissions.has(perm));
  } catch (error) {
    console.error("Error checking permissions:", error);
    return false;
  }
}

/**
 * Require user to have specific permissions, throw error if not
 * @param userId - The user ID to check
 * @param permissions - Array of permission slugs
 * @param errorMessage - Custom error message (optional)
 * @throws Error if user doesn't have required permissions
 */
export async function requirePermission(
  userId: string,
  permissions: string[],
  errorMessage?: string,
): Promise<void> {
  const hasPerms = await hasPermission(userId, permissions);

  if (!hasPerms) {
    throw new Error(
      errorMessage || `Missing required permissions: ${permissions.join(", ")}`,
    );
  }
}

/**
 * Get all permissions for a user (from all their roles)
 * @param userId - The user ID
 * @returns Promise<Permission[]> - Array of permissions
 */
export async function getUserPermissions(
  userId: string,
): Promise<Permission[]> {
  try {
    const userRoles = await prisma.user_roles.findMany({
      where: { userId },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    // Check if user is super or admin
    const isSuperOrAdmin = userRoles.some(
      (ur) => ur.role.slug === "super" || ur.role.slug === "admin",
    );

    if (isSuperOrAdmin) {
      // Return all permissions for super/admin
      const allPermissions = await prisma.permissions.findMany({
        orderBy: [{ module: "asc" }, { slug: "asc" }],
      });
      return allPermissions;
    }

    // Collect unique permissions from all roles
    const permissionMap = new Map<string, Permission>();
    for (const userRole of userRoles) {
      for (const rp of userRole.role.rolePermissions) {
        if (!permissionMap.has(rp.permission.id)) {
          permissionMap.set(rp.permission.id, rp.permission);
        }
      }
    }

    return Array.from(permissionMap.values());
  } catch (error) {
    console.error("Error getting user permissions:", error);
    return [];
  }
}

/**
 * Get all permission slugs for a user (for frontend use)
 * @param userId - The user ID
 * @returns Promise<string[]> - Array of permission slugs
 */
export async function getUserPermissionSlugs(
  userId: string,
): Promise<string[]> {
  const permissions = await getUserPermissions(userId);
  return permissions.map((p) => p.slug);
}

/**
 * Get user's roles
 * @param userId - The user ID
 * @returns Promise<Role[]> - Array of roles
 */
export async function getUserRoles(userId: string): Promise<Role[]> {
  try {
    const userRoles = await prisma.user_roles.findMany({
      where: { userId },
      include: {
        role: true,
      },
    });

    return userRoles.map((ur) => ur.role);
  } catch (error) {
    console.error("Error getting user roles:", error);
    return [];
  }
}

/**
 * Check if a role exists
 * @param roleSlug - The role slug to check
 * @returns Promise<boolean> - True if role exists
 */
export async function roleExists(roleSlug: string): Promise<boolean> {
  const role = await prisma.roles.findUnique({
    where: { slug: roleSlug },
  });
  return !!role;
}

/**
 * Get role details with all permissions
 * @param roleSlug - The role slug
 * @returns Promise<Role with permissions or null>
 */
export async function getRoleWithPermissions(roleSlug: string) {
  return await prisma.roles.findUnique({
    where: { slug: roleSlug },
    include: {
      rolePermissions: {
        include: {
          permission: true,
        },
      },
    },
  });
}

/**
 * Get all roles
 */
export async function getAllRoles() {
  return await prisma.roles.findMany({
    where: { isActive: true },
    include: {
      rolePermissions: {
        include: {
          permission: true,
        },
      },
      _count: {
        select: {
          userRoles: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });
}

/**
 * Get all permissions
 */
export async function getAllPermissions() {
  return await prisma.permissions.findMany({
    orderBy: [{ module: "asc" }, { slug: "asc" }],
  });
}

/**
 * Get all permissions grouped by module (for UI)
 */
export async function getAllPermissionsGrouped() {
  const permissions = await getAllPermissions();

  return permissions.reduce(
    (acc, perm) => {
      if (!acc[perm.module]) {
        acc[perm.module] = [];
      }
      acc[perm.module].push(perm);
      return acc;
    },
    {} as Record<string, typeof permissions>,
  );
}

/**
 * Assign role to user
 * @param userId - The user ID
 * @param roleId - The role ID
 */
export async function assignRoleToUser(userId: string, roleId: string) {
  // Check if already assigned
  const existing = await prisma.user_roles.findFirst({
    where: { userId, roleId },
  });

  if (existing) {
    return existing;
  }

  return await prisma.user_roles.create({
    data: { userId, roleId },
  });
}

/**
 * Remove role from user
 * @param userId - The user ID
 * @param roleId - The role ID
 */
export async function removeRoleFromUser(userId: string, roleId: string) {
  return await prisma.user_roles.deleteMany({
    where: { userId, roleId },
  });
}

/**
 * Update user's roles (replace all)
 * @param userId - The user ID
 * @param roleIds - Array of role IDs
 */
export async function updateUserRoles(userId: string, roleIds: string[]) {
  return await prisma.$transaction([
    prisma.user_roles.deleteMany({ where: { userId } }),
    prisma.user_roles.createMany({
      data: roleIds.map((roleId) => ({ userId, roleId })),
    }),
  ]);
}

/**
 * Update role permissions (replace all)
 * @param roleId - The role ID
 * @param permissionIds - Array of permission IDs
 */
export async function updateRolePermissions(
  roleId: string,
  permissionIds: string[],
) {
  return await prisma.$transaction([
    prisma.role_permissions.deleteMany({ where: { roleId } }),
    prisma.role_permissions.createMany({
      data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
    }),
  ]);
}
