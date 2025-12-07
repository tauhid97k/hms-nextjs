import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import {
  ac,
  admin as adminRole,
  superAdmin,
  user as userRole,
} from "./permissions";

export const authClient = createAuthClient({
  plugins: [
    adminClient({
      ac,
      roles: {
        super: superAdmin,
        admin: adminRole,
        user: userRole,
      },
    }),
  ],
});

export const { signIn, signOut, signUp, useSession } = authClient;
