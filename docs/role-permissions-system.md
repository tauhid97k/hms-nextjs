# Role Permissions System

## Overview

A dynamic role-based access control (RBAC) system that integrates with Better Auth's admin plugin. Permissions are stored in the database and can be managed through the UI.

---

## Database Schema (Already Exists)

### roles

| Field       | Type    | Description                                 |
| ----------- | ------- | ------------------------------------------- |
| id          | UUID    | Primary key                                 |
| name        | String  | Role name (e.g., "Admin", "Doctor")         |
| slug        | String  | URL-friendly slug (e.g., "admin", "doctor") |
| description | String? | Role description                            |
| isSystem    | Boolean | System roles cannot be deleted              |
| isActive    | Boolean | Soft delete flag                            |

### permissions

| Field       | Type    | Description                                     |
| ----------- | ------- | ----------------------------------------------- |
| id          | UUID    | Primary key                                     |
| name        | String  | Display name (e.g., "Create Patient")           |
| slug        | String  | Permission key (e.g., "patient:create")         |
| module      | String  | Group for UI (e.g., "PATIENTS", "APPOINTMENTS") |
| description | String? | Permission description                          |

### role_permissions

Junction table linking roles to permissions.

### user_roles

Junction table linking users to roles (users can have multiple roles).

---

## Permission Format

Permissions use `resource:action` format:

- `patient:create` - Create patients
- `patient:list` - View patient list
- `patient:update` - Update patient info
- `appointment:create` - Create appointments
- `bill:view` - View bills

---

## Permission Groups (Modules)

| Module               | Permissions                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **USERS_MANAGEMENT** | user:list, user:create, user:update, user:delete, user:ban, user:set-role                                                 |
| **ROLES_MANAGEMENT** | role:list, role:create, role:update, role:delete                                                                          |
| **PATIENTS**         | patient:list, patient:create, patient:update, patient:delete, patient:view                                                |
| **APPOINTMENTS**     | appointment:list, appointment:create, appointment:update, appointment:delete, appointment:status                          |
| **PRESCRIPTIONS**    | prescription:list, prescription:create, prescription:update, prescription:delete, prescription:view                       |
| **LAB_TESTS**        | test:list, test:create, test:update, test:status, test:enter-results, test:review, test:report                            |
| **BILLING**          | bill:list, bill:create, bill:update, bill:view, payment:create, payment:list                                              |
| **HOSPITAL**         | room-type:list, room-type:create, room-type:update, room-type:delete                                                      |
|                      | room:list, room:create, room:update, room:delete, room:assign                                                             |
|                      | admission:list, admission:create, admission:discharge, admission:view                                                     |
| **SETTINGS**         | department:manage, specialization:manage, category:manage, medicine:manage, lab:manage, test-type:manage, template:manage |
| **SYSTEM**           | dashboard:view, audit:view                                                                                                |

---

## Default Roles

### Super Admin (super)

- All permissions
- Cannot be deleted
- System role

### Admin (admin)

- All permissions except system-critical ones
- System role

### Doctor (doctor)

- View patients, appointments, prescriptions
- Create/update prescriptions
- View test results
- Dashboard access

### Nurse (nurse)

- View patients, appointments
- Update appointment status
- View prescriptions
- Enter test results

### Receptionist (receptionist)

- Manage patients
- Manage appointments
- Create bills, process payments
- View queue

### Lab Technician (lab_technician)

- View test orders
- Enter test results
- Update test status

### Pathologist (pathologist)

- Review test results
- Approve/reject results
- Generate reports

### Patient (patient)

- View own appointments
- View own prescriptions
- View own test results

---

## Implementation Files

### 1. `lib/permissions.ts`

Better Auth access control definition with all resources and actions.

```typescript
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc } from "better-auth/plugins/admin/access";

const statement = {
  ...defaultStatements,
  patient: ["list", "create", "update", "delete", "view"],
  appointment: ["list", "create", "update", "delete", "status"],
  // ... all resources
} as const;

export const ac = createAccessControl(statement);
export const superAdmin = ac.newRole({ /* all permissions */ });
export const admin = ac.newRole({ /* all permissions */ });
export const user = ac.newRole({ /* basic permissions */ });
```

### 2. `lib/permissions-service.ts`

Runtime permission checking from database.

```typescript
// Check if user has permission
export async function hasPermission(userId: string, permissions: string[]): Promise<boolean>

// Check if user has ANY permission (OR logic)
export async function hasAnyPermission(userId: string, permissions: string[]): Promise<boolean>

// Require permission or throw error
export async function requirePermission(userId: string, permissions: string[]): Promise<void>

// Get all permissions for a user
export async function getUserPermissions(userId: string): Promise<Permission[]>

// Get all roles
export async function getAllRoles(): Promise<Role[]>

// Get all permissions grouped by module
export async function getAllPermissionsGrouped(): Promise<Record<string, Permission[]>>
```

### 3. `lib/auth.ts` (Updated)

Add admin plugin with access control.

```typescript
import { admin } from "better-auth/plugins";
import { ac, superAdmin, admin as adminRole, user } from "./permissions";

export const auth = betterAuth({
  // ... existing config
  plugins: [
    nextCookies(),
    admin({
      ac,
      roles: {
        super: superAdmin,
        admin: adminRole,
        user,
      },
      defaultRole: "user",
    }),
  ],
});
```

### 4. `prisma/seed.ts`

Seed all permissions and default roles.

---

## oRPC Integration

### Permission Middleware

```typescript
// In router/middleware.ts
import { requirePermission } from "@/lib/permissions-service";

export const withPermission = (permissions: string[]) => {
  return async (ctx: Context) => {
    const session = await getSession();
    if (!session?.user?.id) {
      throw new Error("Unauthorized");
    }
    await requirePermission(session.user.id, permissions);
    return ctx;
  };
};
```

### Usage in Routers

```typescript
// In router/patients.ts
export const createPatient = protectedOS
  .use(withPermission(["patient:create"]))
  .route({ method: "POST", path: "/patients" })
  .handler(async ({ input }) => {
    // Create patient
  });
```

---

## UI Components

### 1. Roles Page (`/dashboard/settings/roles`)

- List all roles with permissions count
- Create/Edit role modal
- Assign permissions to role (checkbox grid)
- Delete non-system roles

### 2. Users Page (`/dashboard/settings/users`)

- List all users
- Assign roles to users
- Ban/unban users
- Impersonate users (super admin only)

### 3. Permission Guard Component

```tsx
// components/permission-guard.tsx
export function PermissionGuard({
  permissions,
  children,
  fallback
}: {
  permissions: string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { hasPermission } = usePermissions();

  if (!hasPermission(permissions)) {
    return fallback || null;
  }

  return children;
}
```

### 4. usePermissions Hook

```tsx
// hooks/use-permissions.ts
export function usePermissions() {
  const { data: permissions } = useQuery({
    queryKey: ["user-permissions"],
    queryFn: () => client.permissions.getMyPermissions(),
  });

  const hasPermission = (required: string[]) => {
    if (!permissions) return false;
    return required.every(p => permissions.includes(p));
  };

  const hasAnyPermission = (required: string[]) => {
    if (!permissions) return false;
    return required.some(p => permissions.includes(p));
  };

  return { permissions, hasPermission, hasAnyPermission };
}
```

---

## Sidebar Permission Integration

```tsx
// In sidebar config
const menuItems = [
  {
    title: "Patients",
    href: "/dashboard/patients",
    icon: Users,
    permissions: ["patient:list"],
  },
  {
    title: "Appointments",
    href: "/dashboard/appointments",
    icon: Calendar,
    permissions: ["appointment:list"],
  },
  // ... filter based on user permissions
];
```

---

## Implementation Order

### Phase 1: Core Permission System

1. ✅ Database schema (already exists)
2. Create `lib/permissions.ts` - Better Auth access control
3. Create `lib/permissions-service.ts` - Runtime permission checking
4. Update `lib/auth.ts` - Add admin plugin
5. Create `prisma/seed.ts` - Seed permissions and roles

### Phase 2: oRPC Integration

1. Create permission middleware for oRPC
2. Add permission checks to existing routers
3. Create permissions router (get my permissions, etc.)

### Phase 3: UI Components

1. Create `usePermissions` hook
2. Create `PermissionGuard` component
3. Create Roles management page
4. Create Users management page
5. Update sidebar with permission filtering

### Phase 4: Apply Permissions

1. Add permission guards to all pages
2. Add permission checks to all API routes
3. Hide/show UI elements based on permissions

---

## API Routes

### Permissions

```
GET  /permissions/me           - Get current user's permissions
GET  /permissions              - List all permissions (admin only)
```

### Roles

```
GET    /roles                  - List all roles
GET    /roles/:id              - Get role with permissions
POST   /roles                  - Create role
PUT    /roles/:id              - Update role
DELETE /roles/:id              - Delete role (non-system only)
PUT    /roles/:id/permissions  - Update role permissions
```

### Users (Admin)

```
GET    /admin/users            - List all users
PUT    /admin/users/:id/roles  - Update user roles
POST   /admin/users/:id/ban    - Ban user
POST   /admin/users/:id/unban  - Unban user
```

---

## Notes

- Super admin bypasses all permission checks
- Users can have multiple roles
- Permissions are additive (union of all role permissions)
- System roles (super, admin) cannot be deleted
- Permissions are seeded from code, not created in UI
- Roles can be created/managed in UI
