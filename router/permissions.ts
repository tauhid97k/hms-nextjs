import {
  getAllPermissionsGrouped,
  getAllRoles,
  getUserPermissionSlugs,
  updateRolePermissions,
  updateUserRoles,
} from "@/lib/permissions-service";
import prisma from "@/lib/prisma";
import { Prisma } from "@/prisma/generated/client";
import { ORPCError } from "@orpc/server";
import { array, object, string } from "yup";
import { protectedOS, withPermissions } from "./context";

// Get current user's permissions
export const getMyPermissions = protectedOS
  .route({
    method: "GET",
    path: "/permissions/me",
    summary: "Get current user's permissions",
  })
  .handler(async ({ context }) => {
    const permissions = await getUserPermissionSlugs(context.user.id);
    return permissions;
  });

// Get all permissions grouped by module (admin only)
export const getAllPermissionsRoute = withPermissions(["permission:list"])
  .route({
    method: "GET",
    path: "/permissions",
    summary: "Get all permissions grouped by module",
  })
  .handler(async () => {
    const grouped = await getAllPermissionsGrouped();
    return grouped;
  });

// Get all roles with permissions
export const getRoles = withPermissions(["role:list"])
  .route({
    method: "GET",
    path: "/roles",
    summary: "Get all roles with permissions",
  })
  .handler(async () => {
    const roles = await getAllRoles();
    return roles;
  });

// Get single role with permissions
export const getRole = withPermissions(["role:view"])
  .route({
    method: "GET",
    path: "/roles/:id",
    summary: "Get role by ID with permissions",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const role = await prisma.roles.findUnique({
      where: { id: input },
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
    });

    if (!role) {
      throw new ORPCError("NOT_FOUND", { message: "Role not found" });
    }

    return role;
  });

// Create role
export const createRole = withPermissions(["role:create"])
  .route({
    method: "POST",
    path: "/roles",
    summary: "Create a new role",
  })
  .input(
    object({
      name: string().required().min(2).max(50),
      slug: string().required().min(2).max(50),
      description: string().optional(),
      permissionIds: array().of(string().required()).default([]),
    }),
  )
  .handler(async ({ input }) => {
    // Check if role with same name or slug exists
    const existing = await prisma.roles.findFirst({
      where: {
        OR: [{ name: input.name }, { slug: input.slug }],
      },
    });

    if (existing) {
      throw new ORPCError("CONFLICT", {
        message: "Role with this name or slug already exists",
      });
    }

    const role = await prisma.roles.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description || null,
        isSystem: false,
        isActive: true,
        rolePermissions: {
          create: input.permissionIds.map((permissionId) => ({
            permissionId,
          })),
        },
      },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    return role;
  });

// Update role
export const updateRole = withPermissions(["role:update"])
  .route({
    method: "PATCH",
    path: "/roles/:id",
    summary: "Update a role",
  })
  .input(
    object({
      id: string().required(),
      name: string().optional().min(2).max(50),
      description: string().optional(),
      permissionIds: array().of(string().required()).optional(),
    }),
  )
  .handler(async ({ input }) => {
    const { id, permissionIds, ...data } = input;

    const existing = await prisma.roles.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new ORPCError("NOT_FOUND", { message: "Role not found" });
    }

    // Check name conflict
    if (data.name && data.name !== existing.name) {
      const conflict = await prisma.roles.findFirst({
        where: { name: data.name, id: { not: id } },
      });
      if (conflict) {
        throw new ORPCError("CONFLICT", {
          message: "Role with this name already exists",
        });
      }
    }

    // Update role
    await prisma.roles.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
      },
    });

    // Update permissions if provided
    if (permissionIds !== undefined) {
      await updateRolePermissions(id, permissionIds);
    }

    // Return updated role with permissions
    return await prisma.roles.findUnique({
      where: { id },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  });

// Delete role
export const deleteRole = withPermissions(["role:delete"])
  .route({
    method: "DELETE",
    path: "/roles/:id",
    summary: "Delete a role",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const role = await prisma.roles.findUnique({
      where: { id: input },
      include: {
        _count: {
          select: {
            userRoles: true,
          },
        },
      },
    });

    if (!role) {
      throw new ORPCError("NOT_FOUND", { message: "Role not found" });
    }

    if (role.isSystem) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Cannot delete system role",
      });
    }

    if (role._count.userRoles > 0) {
      throw new ORPCError("BAD_REQUEST", {
        message: `Cannot delete role. ${role._count.userRoles} users are assigned to this role.`,
      });
    }

    await prisma.roles.delete({
      where: { id: input },
    });

    return { success: true, message: "Role deleted successfully" };
  });

// Get all users with roles (admin)
export const getUsers = withPermissions(["user:list"])
  .route({
    method: "GET",
    path: "/admin/users",
    summary: "Get all users with roles",
  })
  .input(
    object({
      search: string().optional(),
      roleId: string().optional(),
    }).optional(),
  )
  .handler(async ({ input }) => {
    const where: Prisma.usersWhereInput = {};

    if (input?.search) {
      where.OR = [
        { name: { contains: input.search, mode: "insensitive" } },
        { email: { contains: input.search, mode: "insensitive" } },
      ];
    }

    if (input?.roleId) {
      where.userRoles = {
        some: { roleId: input.roleId },
      };
    }

    const users = await prisma.users.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        isActive: true,
        createdAt: true,
        userRoles: {
          include: {
            role: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return users;
  });

// Get single user with roles
export const getUser = withPermissions(["user:view"])
  .route({
    method: "GET",
    path: "/admin/users/:id",
    summary: "Get user by ID with roles",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const user = await prisma.users.findUnique({
      where: { id: input },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        isActive: true,
        createdAt: true,
        userRoles: {
          include: {
            role: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new ORPCError("NOT_FOUND", { message: "User not found" });
    }

    return user;
  });

// Update user roles
export const updateUserRolesRoute = withPermissions(["user:set-role"])
  .route({
    method: "PUT",
    path: "/admin/users/:id/roles",
    summary: "Update user roles",
  })
  .input(
    object({
      id: string().required(),
      roleIds: array().of(string().required()).required(),
    }),
  )
  .handler(async ({ input }) => {
    const { id, roleIds } = input;

    const user = await prisma.users.findUnique({
      where: { id },
    });

    if (!user) {
      throw new ORPCError("NOT_FOUND", { message: "User not found" });
    }

    await updateUserRoles(id, roleIds);

    return await prisma.users.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        userRoles: {
          include: {
            role: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    });
  });

// Toggle user active status
export const toggleUserStatus = withPermissions(["user:ban"])
  .route({
    method: "PUT",
    path: "/admin/users/:id/status",
    summary: "Toggle user active status",
  })
  .input(
    object({
      id: string().required(),
      isActive: string().required(), // "true" or "false"
    }),
  )
  .handler(async ({ input }) => {
    const { id, isActive } = input;

    const user = await prisma.users.findUnique({
      where: { id },
    });

    if (!user) {
      throw new ORPCError("NOT_FOUND", { message: "User not found" });
    }

    const updated = await prisma.users.update({
      where: { id },
      data: { isActive: isActive === "true" },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    return updated;
  });
