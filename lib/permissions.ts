import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

/**
 * Permission Statement Definition
 * Format: resource: [actions]
 *
 * This defines all available permissions in the system.
 * Use `as const` for proper TypeScript inference.
 */
export const statement = {
  ...defaultStatements, // Includes default admin permissions (user, session)

  // User Management
  user: [
    "list",
    "create",
    "update",
    "delete",
    "view",
    "ban",
    "set-role",
    "set-password",
    "impersonate",
  ],
  session: ["list", "revoke"],

  // Role & Permission Management
  role: ["list", "create", "update", "delete", "view"],
  permission: ["list"],

  // Patient Management
  patient: ["list", "create", "update", "delete", "view"],

  // Appointment Management
  appointment: [
    "list",
    "create",
    "update",
    "delete",
    "view",
    "status",
    "queue",
  ],

  // Prescription Management
  prescription: ["list", "create", "update", "delete", "view"],

  // Lab & Test Management
  test: ["list", "create", "update", "delete", "view", "status"],
  testOrder: ["list", "create", "update", "delete", "view", "status"],
  testResult: [
    "list",
    "create",
    "update",
    "view",
    "enter",
    "review",
    "approve",
    "reject",
    "release",
    "deliver",
  ],
  testTemplate: ["list", "create", "update", "delete", "view"],
  lab: ["list", "create", "update", "delete", "view"],

  // Billing & Payments
  bill: ["list", "create", "update", "view", "status"],
  payment: ["list", "create", "view"],

  // Hospital Management (Rooms, Admissions)
  roomType: ["list", "create", "update", "delete"],
  room: ["list", "create", "update", "delete", "view", "assign"],
  admission: ["list", "create", "update", "view", "discharge"],

  // Settings & Configuration
  department: ["list", "create", "update", "delete"],
  specialization: ["list", "create", "update", "delete"],
  category: ["list", "create", "update", "delete"],
  medicine: ["list", "create", "update", "delete"],
  doctor: ["list", "create", "update", "delete", "view"],

  // System
  dashboard: ["view", "stats"],
  audit: ["view"],
  settings: ["view", "update"],
} as const;

// Create access controller
export const ac = createAccessControl(statement);

/**
 * Super Admin Role
 * Has ALL permissions - full system access
 */
export const superAdmin = ac.newRole({
  ...adminAc.statements,
  user: [
    "list",
    "create",
    "update",
    "delete",
    "view",
    "ban",
    "set-role",
    "set-password",
    "impersonate",
  ],
  session: ["list", "revoke"],
  role: ["list", "create", "update", "delete", "view"],
  permission: ["list"],
  patient: ["list", "create", "update", "delete", "view"],
  appointment: [
    "list",
    "create",
    "update",
    "delete",
    "view",
    "status",
    "queue",
  ],
  prescription: ["list", "create", "update", "delete", "view"],
  test: ["list", "create", "update", "delete", "view", "status"],
  testOrder: ["list", "create", "update", "delete", "view", "status"],
  testResult: [
    "list",
    "create",
    "update",
    "view",
    "enter",
    "review",
    "approve",
    "reject",
    "release",
    "deliver",
  ],
  testTemplate: ["list", "create", "update", "delete", "view"],
  lab: ["list", "create", "update", "delete", "view"],
  bill: ["list", "create", "update", "view", "status"],
  payment: ["list", "create", "view"],
  roomType: ["list", "create", "update", "delete"],
  room: ["list", "create", "update", "delete", "view", "assign"],
  admission: ["list", "create", "update", "view", "discharge"],
  department: ["list", "create", "update", "delete"],
  specialization: ["list", "create", "update", "delete"],
  category: ["list", "create", "update", "delete"],
  medicine: ["list", "create", "update", "delete"],
  doctor: ["list", "create", "update", "delete", "view"],
  dashboard: ["view", "stats"],
  audit: ["view"],
  settings: ["view", "update"],
});

/**
 * Admin Role
 * Has all permissions (same as super admin for now)
 */
export const admin = ac.newRole({
  ...adminAc.statements,
  user: [
    "list",
    "create",
    "update",
    "delete",
    "view",
    "ban",
    "set-role",
    "set-password",
  ],
  session: ["list", "revoke"],
  role: ["list", "create", "update", "delete", "view"],
  permission: ["list"],
  patient: ["list", "create", "update", "delete", "view"],
  appointment: [
    "list",
    "create",
    "update",
    "delete",
    "view",
    "status",
    "queue",
  ],
  prescription: ["list", "create", "update", "delete", "view"],
  test: ["list", "create", "update", "delete", "view", "status"],
  testOrder: ["list", "create", "update", "delete", "view", "status"],
  testResult: [
    "list",
    "create",
    "update",
    "view",
    "enter",
    "review",
    "approve",
    "reject",
    "release",
    "deliver",
  ],
  testTemplate: ["list", "create", "update", "delete", "view"],
  lab: ["list", "create", "update", "delete", "view"],
  bill: ["list", "create", "update", "view", "status"],
  payment: ["list", "create", "view"],
  roomType: ["list", "create", "update", "delete"],
  room: ["list", "create", "update", "delete", "view", "assign"],
  admission: ["list", "create", "update", "view", "discharge"],
  department: ["list", "create", "update", "delete"],
  specialization: ["list", "create", "update", "delete"],
  category: ["list", "create", "update", "delete"],
  medicine: ["list", "create", "update", "delete"],
  doctor: ["list", "create", "update", "delete", "view"],
  dashboard: ["view", "stats"],
  audit: ["view"],
  settings: ["view", "update"],
});

/**
 * User Role
 * Basic permissions - dashboard access only
 */
export const user = ac.newRole({
  dashboard: ["view"],
});

// Export role types for type safety
export type PermissionResource = keyof typeof statement;
export type PermissionAction<R extends PermissionResource> =
  (typeof statement)[R][number];
