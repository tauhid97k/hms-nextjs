import { auth } from "@/lib/auth";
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
