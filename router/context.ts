import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions-service";
import { ORPCError, os as baseOS } from "@orpc/server";

// Base OS with headers context for better-auth integration
export const os = baseOS.$context<{ headers: Headers }>();

// Auth middleware that validates session
const authMiddleware = os.middleware(async ({ context, next }) => {
  const sessionData = await auth.api.getSession({
    headers: context.headers,
  });

  if (!sessionData?.session || !sessionData?.user) {
    throw new ORPCError("UNAUTHORIZED");
  }

  return next({
    context: {
      session: sessionData.session,
      user: sessionData.user,
    },
  });
});

// Protected OS that requires authentication
export const protectedOS = os.use(authMiddleware);

/**
 * Create permission middleware for specific permissions
 * @param permissions - Array of permission slugs (e.g., ["patient:create", "patient:list"])
 * @returns Middleware that validates permissions
 */
const createPermissionMiddleware = (permissions: string[]) => {
  return os.middleware(async ({ context, next }) => {
    // First check auth
    const sessionData = await auth.api.getSession({
      headers: context.headers,
    });

    if (!sessionData?.session || !sessionData?.user) {
      throw new ORPCError("UNAUTHORIZED");
    }

    const userId = sessionData.user.id;
    const hasPerms = await hasPermission(userId, permissions);

    if (!hasPerms) {
      throw new ORPCError("FORBIDDEN", {
        message: `Missing required permissions: ${permissions.join(", ")}`,
      });
    }

    return next({
      context: {
        session: sessionData.session,
        user: sessionData.user,
        permissions,
      },
    });
  });
};

/**
 * Create a protected OS with specific permissions
 * Use this for routes that require specific permissions
 *
 * @param permissions - Array of permission slugs
 * @returns Protected OS with permission check
 *
 * @example
 * ```ts
 * export const createPatient = withPermissions(["patient:create"])
 *   .route({ method: "POST", path: "/patients" })
 *   .handler(async ({ input }) => { ... });
 * ```
 */
export const withPermissions = (permissions: string[]) => {
  return os.use(createPermissionMiddleware(permissions));
};
