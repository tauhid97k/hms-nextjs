import { hashPassword } from "better-auth/crypto";
import { format } from "date-fns";
import {
  BillableType,
  BloodGroup,
  Gender,
  PrismaClient,
} from "./generated/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seeding...");

  // Clear existing data (optional - comment out if you want to keep existing data)
  console.log("🗑️  Clearing existing data...");

  // Clear in correct order (respecting foreign keys)
  await prisma.prescription_tests.deleteMany();
  await prisma.prescription_items.deleteMany();
  await prisma.prescriptions.deleteMany();
  await prisma.test_results.deleteMany();
  await prisma.test_orders.deleteMany();
  await prisma.bill_items.deleteMany();
  await prisma.payments.deleteMany();
  await prisma.bills.deleteMany();
  await prisma.appointments.deleteMany();
  await prisma.employee_specializations.deleteMany();
  await prisma.employees.deleteMany();
  await prisma.test_templates.deleteMany(); // Must be before test_types (FK constraint)
  await prisma.test_types.deleteMany();
  await prisma.labs.deleteMany();
  await prisma.medicines.deleteMany();
  await prisma.medicine_instructions.deleteMany();
  await prisma.specializations.deleteMany();
  await prisma.patients.deleteMany();
  await prisma.documents.deleteMany();
  await prisma.notifications.deleteMany();
  await prisma.sessions.deleteMany();
  await prisma.verifications.deleteMany();
  await prisma.accounts.deleteMany();
  await prisma.user_roles.deleteMany();
  await prisma.role_permissions.deleteMany();
  await prisma.users.deleteMany();
  await prisma.roles.deleteMany();
  await prisma.permissions.deleteMany();
  await prisma.departments.deleteMany();
  await prisma.settings.deleteMany();
  await prisma.transactions.deleteMany();
  await prisma.ledger_accounts.deleteMany();
  await prisma.audit_logs.deleteMany();
  await prisma.categories.deleteMany();
  await prisma.payment_methods.deleteMany();

  // 1. Create Payment Methods
  console.log("💳 Creating payment methods...");
  const paymentMethods = await prisma.payment_methods.createMany({
    data: [
      { name: "Cash" },
      { name: "bKash" },
      { name: "Nagad" },
      { name: "Rocket" },
      { name: "Upay" },
      { name: "Card" },
      { name: "Bank Transfer" },
    ],
  });
  console.log(`✅ Created ${paymentMethods.count} payment methods`);

  // 2. Create Departments
  console.log("🏥 Creating departments...");
  const cardiology = await prisma.departments.create({
    data: {
      name: "Cardiology",
      code: "CARD",
      description: "Heart and cardiovascular system treatment",
      isActive: true,
    },
  });

  const orthopedics = await prisma.departments.create({
    data: {
      name: "Orthopedics",
      code: "ORTHO",
      description: "Bone, joint, and muscle treatment",
      isActive: true,
    },
  });

  const pediatrics = await prisma.departments.create({
    data: {
      name: "Pediatrics",
      code: "PED",
      description: "Children's healthcare",
      isActive: true,
    },
  });

  const laboratory = await prisma.departments.create({
    data: {
      name: "Laboratory",
      code: "LAB",
      description: "Diagnostic testing and analysis",
      isActive: true,
    },
  });

  const radiology = await prisma.departments.create({
    data: {
      name: "Radiology",
      code: "RAD",
      description: "Medical imaging and diagnostics",
      isActive: true,
    },
  });

  // 2. Create Specializations
  console.log("🎓 Creating specializations...");
  const interventionalCardiology = await prisma.specializations.create({
    data: {
      name: "Interventional Cardiology",
      code: "INT-CARD",
      description: "Catheter-based treatment of heart disease",
      isActive: true,
    },
  });

  const sportsMedicine = await prisma.specializations.create({
    data: {
      name: "Sports Medicine",
      code: "SPORTS",
      description: "Treatment of sports-related injuries",
      isActive: true,
    },
  });

  const generalPediatrics = await prisma.specializations.create({
    data: {
      name: "General Pediatrics",
      code: "GEN-PED",
      description: "Comprehensive healthcare for children",
      isActive: true,
    },
  });

  const clinicalPathology = await prisma.specializations.create({
    data: {
      name: "Clinical Pathology",
      code: "CLIN-PATH",
      description: "Laboratory diagnosis and testing",
      isActive: true,
    },
  });

  // 3. Create Roles
  console.log("👤 Creating roles...");
  const superAdminRole = await prisma.roles.create({
    data: {
      name: "Super Admin",
      slug: "super",
      description: "Full system access with all permissions",
      isSystem: true,
      isActive: true,
    },
  });

  const adminRole = await prisma.roles.create({
    data: {
      name: "Admin",
      slug: "admin",
      description: "Administrative access",
      isSystem: true,
      isActive: true,
    },
  });

  const doctorRole = await prisma.roles.create({
    data: {
      name: "Doctor",
      slug: "doctor",
      description: "Medical practitioner",
      isSystem: true,
      isActive: true,
    },
  });

  const nurseRole = await prisma.roles.create({
    data: {
      name: "Nurse",
      slug: "nurse",
      description: "Nursing staff",
      isSystem: true,
      isActive: true,
    },
  });

  const receptionistRole = await prisma.roles.create({
    data: {
      name: "Receptionist",
      slug: "receptionist",
      description: "Front desk and patient registration",
      isSystem: true,
      isActive: true,
    },
  });

  const labTechRole = await prisma.roles.create({
    data: {
      name: "Lab Technician",
      slug: "lab_technician",
      description: "Laboratory testing specialist",
      isSystem: true,
      isActive: true,
    },
  });

  const pathologistRole = await prisma.roles.create({
    data: {
      name: "Pathologist",
      slug: "pathologist",
      description: "Lab result reviewer and approver",
      isSystem: true,
      isActive: true,
    },
  });

  const userRole = await prisma.roles.create({
    data: {
      name: "User",
      slug: "user",
      description: "Basic user with minimal access",
      isSystem: true,
      isActive: true,
    },
  });

  // 4. Create Permissions
  console.log("🔐 Creating permissions...");
  const permissions = [
    // User Management
    {
      name: "List Users",
      slug: "user:list",
      module: "USERS_MANAGEMENT",
      description: "View list of users",
    },
    {
      name: "Create User",
      slug: "user:create",
      module: "USERS_MANAGEMENT",
      description: "Create new users",
    },
    {
      name: "Update User",
      slug: "user:update",
      module: "USERS_MANAGEMENT",
      description: "Update user information",
    },
    {
      name: "Delete User",
      slug: "user:delete",
      module: "USERS_MANAGEMENT",
      description: "Delete users",
    },
    {
      name: "View User",
      slug: "user:view",
      module: "USERS_MANAGEMENT",
      description: "View user details",
    },
    {
      name: "Ban User",
      slug: "user:ban",
      module: "USERS_MANAGEMENT",
      description: "Ban or unban users",
    },
    {
      name: "Set User Role",
      slug: "user:set-role",
      module: "USERS_MANAGEMENT",
      description: "Assign roles to users",
    },
    {
      name: "Set User Password",
      slug: "user:set-password",
      module: "USERS_MANAGEMENT",
      description: "Reset user passwords",
    },
    {
      name: "Impersonate User",
      slug: "user:impersonate",
      module: "USERS_MANAGEMENT",
      description: "Impersonate other users",
    },
    {
      name: "List Sessions",
      slug: "session:list",
      module: "USERS_MANAGEMENT",
      description: "View user sessions",
    },
    {
      name: "Revoke Session",
      slug: "session:revoke",
      module: "USERS_MANAGEMENT",
      description: "Revoke user sessions",
    },

    // Role & Permission Management
    {
      name: "List Roles",
      slug: "role:list",
      module: "ROLES_MANAGEMENT",
      description: "View list of roles",
    },
    {
      name: "Create Role",
      slug: "role:create",
      module: "ROLES_MANAGEMENT",
      description: "Create new roles",
    },
    {
      name: "Update Role",
      slug: "role:update",
      module: "ROLES_MANAGEMENT",
      description: "Update role permissions",
    },
    {
      name: "Delete Role",
      slug: "role:delete",
      module: "ROLES_MANAGEMENT",
      description: "Delete roles",
    },
    {
      name: "View Role",
      slug: "role:view",
      module: "ROLES_MANAGEMENT",
      description: "View role details",
    },
    {
      name: "List Permissions",
      slug: "permission:list",
      module: "ROLES_MANAGEMENT",
      description: "View all permissions",
    },

    // Patient Management
    {
      name: "List Patients",
      slug: "patient:list",
      module: "PATIENTS",
      description: "View patient list",
    },
    {
      name: "Create Patient",
      slug: "patient:create",
      module: "PATIENTS",
      description: "Register new patients",
    },
    {
      name: "Update Patient",
      slug: "patient:update",
      module: "PATIENTS",
      description: "Update patient information",
    },
    {
      name: "Delete Patient",
      slug: "patient:delete",
      module: "PATIENTS",
      description: "Delete patients",
    },
    {
      name: "View Patient",
      slug: "patient:view",
      module: "PATIENTS",
      description: "View patient details",
    },

    // Appointment Management
    {
      name: "List Appointments",
      slug: "appointment:list",
      module: "APPOINTMENTS",
      description: "View appointment list",
    },
    {
      name: "Create Appointment",
      slug: "appointment:create",
      module: "APPOINTMENTS",
      description: "Create new appointments",
    },
    {
      name: "Update Appointment",
      slug: "appointment:update",
      module: "APPOINTMENTS",
      description: "Update appointments",
    },
    {
      name: "Delete Appointment",
      slug: "appointment:delete",
      module: "APPOINTMENTS",
      description: "Cancel appointments",
    },
    {
      name: "View Appointment",
      slug: "appointment:view",
      module: "APPOINTMENTS",
      description: "View appointment details",
    },
    {
      name: "Update Appointment Status",
      slug: "appointment:status",
      module: "APPOINTMENTS",
      description: "Change appointment status",
    },
    {
      name: "Manage Queue",
      slug: "appointment:queue",
      module: "APPOINTMENTS",
      description: "Manage patient queue",
    },

    // Prescription Management
    {
      name: "List Prescriptions",
      slug: "prescription:list",
      module: "PRESCRIPTIONS",
      description: "View prescription list",
    },
    {
      name: "Create Prescription",
      slug: "prescription:create",
      module: "PRESCRIPTIONS",
      description: "Create prescriptions",
    },
    {
      name: "Update Prescription",
      slug: "prescription:update",
      module: "PRESCRIPTIONS",
      description: "Update prescriptions",
    },
    {
      name: "Delete Prescription",
      slug: "prescription:delete",
      module: "PRESCRIPTIONS",
      description: "Delete prescriptions",
    },
    {
      name: "View Prescription",
      slug: "prescription:view",
      module: "PRESCRIPTIONS",
      description: "View prescription details",
    },

    // Test Type Management
    {
      name: "List Test Types",
      slug: "test:list",
      module: "LAB_TESTS",
      description: "View test types",
    },
    {
      name: "Create Test Type",
      slug: "test:create",
      module: "LAB_TESTS",
      description: "Create test types",
    },
    {
      name: "Update Test Type",
      slug: "test:update",
      module: "LAB_TESTS",
      description: "Update test types",
    },
    {
      name: "Delete Test Type",
      slug: "test:delete",
      module: "LAB_TESTS",
      description: "Delete test types",
    },
    {
      name: "View Test Type",
      slug: "test:view",
      module: "LAB_TESTS",
      description: "View test type details",
    },
    {
      name: "Toggle Test Status",
      slug: "test:status",
      module: "LAB_TESTS",
      description: "Enable/disable test types",
    },

    // Test Order Management
    {
      name: "List Test Orders",
      slug: "testOrder:list",
      module: "LAB_TESTS",
      description: "View test orders",
    },
    {
      name: "Create Test Order",
      slug: "testOrder:create",
      module: "LAB_TESTS",
      description: "Create test orders",
    },
    {
      name: "Update Test Order",
      slug: "testOrder:update",
      module: "LAB_TESTS",
      description: "Update test orders",
    },
    {
      name: "Delete Test Order",
      slug: "testOrder:delete",
      module: "LAB_TESTS",
      description: "Delete test orders",
    },
    {
      name: "View Test Order",
      slug: "testOrder:view",
      module: "LAB_TESTS",
      description: "View test order details",
    },
    {
      name: "Update Test Order Status",
      slug: "testOrder:status",
      module: "LAB_TESTS",
      description: "Change test order status",
    },

    // Test Result Management
    {
      name: "List Test Results",
      slug: "testResult:list",
      module: "LAB_TESTS",
      description: "View test results",
    },
    {
      name: "Create Test Result",
      slug: "testResult:create",
      module: "LAB_TESTS",
      description: "Create test results",
    },
    {
      name: "Update Test Result",
      slug: "testResult:update",
      module: "LAB_TESTS",
      description: "Update test results",
    },
    {
      name: "View Test Result",
      slug: "testResult:view",
      module: "LAB_TESTS",
      description: "View test result details",
    },
    {
      name: "Enter Test Results",
      slug: "testResult:enter",
      module: "LAB_TESTS",
      description: "Enter lab test results",
    },
    {
      name: "Review Test Results",
      slug: "testResult:review",
      module: "LAB_TESTS",
      description: "Review submitted results",
    },
    {
      name: "Approve Test Results",
      slug: "testResult:approve",
      module: "LAB_TESTS",
      description: "Approve test results",
    },
    {
      name: "Reject Test Results",
      slug: "testResult:reject",
      module: "LAB_TESTS",
      description: "Reject test results",
    },
    {
      name: "Release Test Results",
      slug: "testResult:release",
      module: "LAB_TESTS",
      description: "Release results for delivery",
    },
    {
      name: "Deliver Test Results",
      slug: "testResult:deliver",
      module: "LAB_TESTS",
      description: "Mark results as delivered",
    },

    // Test Template Management
    {
      name: "List Test Templates",
      slug: "testTemplate:list",
      module: "LAB_TESTS",
      description: "View test templates",
    },
    {
      name: "Create Test Template",
      slug: "testTemplate:create",
      module: "LAB_TESTS",
      description: "Create test templates",
    },
    {
      name: "Update Test Template",
      slug: "testTemplate:update",
      module: "LAB_TESTS",
      description: "Update test templates",
    },
    {
      name: "Delete Test Template",
      slug: "testTemplate:delete",
      module: "LAB_TESTS",
      description: "Delete test templates",
    },
    {
      name: "View Test Template",
      slug: "testTemplate:view",
      module: "LAB_TESTS",
      description: "View template details",
    },

    // Lab Management
    {
      name: "List Labs",
      slug: "lab:list",
      module: "LAB_TESTS",
      description: "View labs",
    },
    {
      name: "Create Lab",
      slug: "lab:create",
      module: "LAB_TESTS",
      description: "Create labs",
    },
    {
      name: "Update Lab",
      slug: "lab:update",
      module: "LAB_TESTS",
      description: "Update labs",
    },
    {
      name: "Delete Lab",
      slug: "lab:delete",
      module: "LAB_TESTS",
      description: "Delete labs",
    },
    {
      name: "View Lab",
      slug: "lab:view",
      module: "LAB_TESTS",
      description: "View lab details",
    },

    // Billing Management
    {
      name: "List Bills",
      slug: "bill:list",
      module: "BILLING",
      description: "View bills",
    },
    {
      name: "Create Bill",
      slug: "bill:create",
      module: "BILLING",
      description: "Create bills",
    },
    {
      name: "Update Bill",
      slug: "bill:update",
      module: "BILLING",
      description: "Update bills",
    },
    {
      name: "View Bill",
      slug: "bill:view",
      module: "BILLING",
      description: "View bill details",
    },
    {
      name: "Update Bill Status",
      slug: "bill:status",
      module: "BILLING",
      description: "Change bill status",
    },
    {
      name: "List Payments",
      slug: "payment:list",
      module: "BILLING",
      description: "View payments",
    },
    {
      name: "Create Payment",
      slug: "payment:create",
      module: "BILLING",
      description: "Process payments",
    },
    {
      name: "View Payment",
      slug: "payment:view",
      module: "BILLING",
      description: "View payment details",
    },

    // Hospital Management (Rooms, Admissions)
    {
      name: "List Room Types",
      slug: "roomType:list",
      module: "HOSPITAL",
      description: "View room types",
    },
    {
      name: "Create Room Type",
      slug: "roomType:create",
      module: "HOSPITAL",
      description: "Create room types",
    },
    {
      name: "Update Room Type",
      slug: "roomType:update",
      module: "HOSPITAL",
      description: "Update room types",
    },
    {
      name: "Delete Room Type",
      slug: "roomType:delete",
      module: "HOSPITAL",
      description: "Delete room types",
    },
    {
      name: "List Rooms",
      slug: "room:list",
      module: "HOSPITAL",
      description: "View rooms",
    },
    {
      name: "Create Room",
      slug: "room:create",
      module: "HOSPITAL",
      description: "Create rooms",
    },
    {
      name: "Update Room",
      slug: "room:update",
      module: "HOSPITAL",
      description: "Update rooms",
    },
    {
      name: "Delete Room",
      slug: "room:delete",
      module: "HOSPITAL",
      description: "Delete rooms",
    },
    {
      name: "View Room",
      slug: "room:view",
      module: "HOSPITAL",
      description: "View room details",
    },
    {
      name: "Assign Room",
      slug: "room:assign",
      module: "HOSPITAL",
      description: "Assign users to rooms",
    },
    {
      name: "List Admissions",
      slug: "admission:list",
      module: "HOSPITAL",
      description: "View admissions",
    },
    {
      name: "Create Admission",
      slug: "admission:create",
      module: "HOSPITAL",
      description: "Admit patients",
    },
    {
      name: "Update Admission",
      slug: "admission:update",
      module: "HOSPITAL",
      description: "Update admissions",
    },
    {
      name: "View Admission",
      slug: "admission:view",
      module: "HOSPITAL",
      description: "View admission details",
    },
    {
      name: "Discharge Patient",
      slug: "admission:discharge",
      module: "HOSPITAL",
      description: "Discharge patients",
    },

    // Settings & Configuration
    {
      name: "List Departments",
      slug: "department:list",
      module: "SETTINGS",
      description: "View departments",
    },
    {
      name: "Create Department",
      slug: "department:create",
      module: "SETTINGS",
      description: "Create departments",
    },
    {
      name: "Update Department",
      slug: "department:update",
      module: "SETTINGS",
      description: "Update departments",
    },
    {
      name: "Delete Department",
      slug: "department:delete",
      module: "SETTINGS",
      description: "Delete departments",
    },
    {
      name: "List Specializations",
      slug: "specialization:list",
      module: "SETTINGS",
      description: "View specializations",
    },
    {
      name: "Create Specialization",
      slug: "specialization:create",
      module: "SETTINGS",
      description: "Create specializations",
    },
    {
      name: "Update Specialization",
      slug: "specialization:update",
      module: "SETTINGS",
      description: "Update specializations",
    },
    {
      name: "Delete Specialization",
      slug: "specialization:delete",
      module: "SETTINGS",
      description: "Delete specializations",
    },
    {
      name: "List Categories",
      slug: "category:list",
      module: "SETTINGS",
      description: "View categories",
    },
    {
      name: "Create Category",
      slug: "category:create",
      module: "SETTINGS",
      description: "Create categories",
    },
    {
      name: "Update Category",
      slug: "category:update",
      module: "SETTINGS",
      description: "Update categories",
    },
    {
      name: "Delete Category",
      slug: "category:delete",
      module: "SETTINGS",
      description: "Delete categories",
    },
    {
      name: "List Medicines",
      slug: "medicine:list",
      module: "SETTINGS",
      description: "View medicines",
    },
    {
      name: "Create Medicine",
      slug: "medicine:create",
      module: "SETTINGS",
      description: "Create medicines",
    },
    {
      name: "Update Medicine",
      slug: "medicine:update",
      module: "SETTINGS",
      description: "Update medicines",
    },
    {
      name: "Delete Medicine",
      slug: "medicine:delete",
      module: "SETTINGS",
      description: "Delete medicines",
    },
    {
      name: "List Doctors",
      slug: "doctor:list",
      module: "SETTINGS",
      description: "View doctors",
    },
    {
      name: "Create Doctor",
      slug: "doctor:create",
      module: "SETTINGS",
      description: "Create doctors",
    },
    {
      name: "Update Doctor",
      slug: "doctor:update",
      module: "SETTINGS",
      description: "Update doctors",
    },
    {
      name: "Delete Doctor",
      slug: "doctor:delete",
      module: "SETTINGS",
      description: "Delete doctors",
    },
    {
      name: "View Doctor",
      slug: "doctor:view",
      module: "SETTINGS",
      description: "View doctor details",
    },

    // System
    {
      name: "View Dashboard",
      slug: "dashboard:view",
      module: "SYSTEM",
      description: "Access dashboard",
    },
    {
      name: "View Dashboard Stats",
      slug: "dashboard:stats",
      module: "SYSTEM",
      description: "View dashboard statistics",
    },
    {
      name: "View Audit Logs",
      slug: "audit:view",
      module: "SYSTEM",
      description: "View audit logs",
    },
    {
      name: "View Settings",
      slug: "settings:view",
      module: "SYSTEM",
      description: "View system settings",
    },
    {
      name: "Update Settings",
      slug: "settings:update",
      module: "SYSTEM",
      description: "Update system settings",
    },
  ];

  const createdPermissions = await Promise.all(
    permissions.map((p) => prisma.permissions.create({ data: p })),
  );

  // 5. Assign Permissions to Roles
  console.log("🔗 Assigning permissions to roles...");

  // Helper function to get permission IDs by slugs
  const getPermissionIds = (slugs: string[]) =>
    createdPermissions.filter((p) => slugs.includes(p.slug)).map((p) => p.id);

  // Super Admin gets all permissions
  await Promise.all(
    createdPermissions.map((p) =>
      prisma.role_permissions.create({
        data: {
          roleId: superAdminRole.id,
          permissionId: p.id,
        },
      }),
    ),
  );

  // Admin gets all permissions
  await Promise.all(
    createdPermissions.map((p) =>
      prisma.role_permissions.create({
        data: {
          roleId: adminRole.id,
          permissionId: p.id,
        },
      }),
    ),
  );

  // Doctor permissions
  const doctorPermSlugs = [
    "patient:list",
    "patient:view",
    "appointment:list",
    "appointment:view",
    "appointment:status",
    "appointment:queue",
    "prescription:list",
    "prescription:create",
    "prescription:update",
    "prescription:view",
    "testOrder:list",
    "testOrder:create",
    "testOrder:view",
    "testResult:list",
    "testResult:view",
    "bill:list",
    "bill:view",
    "dashboard:view",
    "dashboard:stats",
  ];
  const doctorPermIds = getPermissionIds(doctorPermSlugs);
  await Promise.all(
    doctorPermIds.map((permissionId) =>
      prisma.role_permissions.create({
        data: { roleId: doctorRole.id, permissionId },
      }),
    ),
  );

  // Nurse permissions
  const nursePermSlugs = [
    "patient:list",
    "patient:view",
    "appointment:list",
    "appointment:view",
    "appointment:status",
    "appointment:queue",
    "prescription:list",
    "prescription:view",
    "testOrder:list",
    "testOrder:view",
    "testOrder:status",
    "testResult:list",
    "testResult:view",
    "testResult:enter",
    "admission:list",
    "admission:view",
    "dashboard:view",
  ];
  const nursePermIds = getPermissionIds(nursePermSlugs);
  await Promise.all(
    nursePermIds.map((permissionId) =>
      prisma.role_permissions.create({
        data: { roleId: nurseRole.id, permissionId },
      }),
    ),
  );

  // Receptionist permissions
  const receptionistPermSlugs = [
    "patient:list",
    "patient:create",
    "patient:update",
    "patient:view",
    "appointment:list",
    "appointment:create",
    "appointment:update",
    "appointment:view",
    "appointment:status",
    "appointment:queue",
    "bill:list",
    "bill:create",
    "bill:view",
    "bill:status",
    "payment:list",
    "payment:create",
    "payment:view",
    "admission:list",
    "admission:create",
    "admission:view",
    "dashboard:view",
  ];
  const receptionistPermIds = getPermissionIds(receptionistPermSlugs);
  await Promise.all(
    receptionistPermIds.map((permissionId) =>
      prisma.role_permissions.create({
        data: { roleId: receptionistRole.id, permissionId },
      }),
    ),
  );

  // Lab Technician permissions
  const labTechPermSlugs = [
    "testOrder:list",
    "testOrder:view",
    "testOrder:status",
    "testResult:list",
    "testResult:create",
    "testResult:update",
    "testResult:view",
    "testResult:enter",
    "testTemplate:list",
    "testTemplate:view",
    "lab:list",
    "lab:view",
    "patient:list",
    "patient:view",
    "dashboard:view",
  ];
  const labTechPermIds = getPermissionIds(labTechPermSlugs);
  await Promise.all(
    labTechPermIds.map((permissionId) =>
      prisma.role_permissions.create({
        data: { roleId: labTechRole.id, permissionId },
      }),
    ),
  );

  // Pathologist permissions
  const pathologistPermSlugs = [
    "testOrder:list",
    "testOrder:view",
    "testResult:list",
    "testResult:view",
    "testResult:review",
    "testResult:approve",
    "testResult:reject",
    "testResult:release",
    "testTemplate:list",
    "testTemplate:view",
    "lab:list",
    "lab:view",
    "patient:list",
    "patient:view",
    "dashboard:view",
  ];
  const pathologistPermIds = getPermissionIds(pathologistPermSlugs);
  await Promise.all(
    pathologistPermIds.map((permissionId) =>
      prisma.role_permissions.create({
        data: { roleId: pathologistRole.id, permissionId },
      }),
    ),
  );

  // User role - minimal permissions
  const userPermSlugs = ["dashboard:view"];
  const userPermIds = getPermissionIds(userPermSlugs);
  await Promise.all(
    userPermIds.map((permissionId) =>
      prisma.role_permissions.create({
        data: { roleId: userRole.id, permissionId },
      }),
    ),
  );

  // 6. Create Users & Employees (Transaction-based like the API)
  console.log("👥 Creating users and employees...");
  const hashedPassword = await hashPassword("password123");

  // Admin User (no employee profile)
  const adminUser = await prisma.users.create({
    data: {
      name: "Admin User",
      email: "admin@hospital.com",
      emailVerified: true,
      phone: "+1234567890",
      isActive: true,
    },
  });

  await prisma.accounts.create({
    data: {
      userId: adminUser.id,
      accountId: adminUser.email,
      providerId: "credential",
      password: hashedPassword,
    },
  });

  await prisma.user_roles.create({
    data: {
      userId: adminUser.id,
      roleId: superAdminRole.id,
    },
  });

  // Dr. Smith - Cardiologist
  const drSmith = await prisma.users.create({
    data: {
      name: "Dr. John Smith",
      email: "dr.smith@hospital.com",
      emailVerified: true,
      phone: "+1234567891",
      isActive: true,
    },
  });

  await prisma.accounts.create({
    data: {
      userId: drSmith.id,
      accountId: drSmith.email,
      providerId: "credential",
      password: hashedPassword,
    },
  });

  await prisma.user_roles.create({
    data: {
      userId: drSmith.id,
      roleId: doctorRole.id,
    },
  });

  const drSmithEmployee = await prisma.employees.create({
    data: {
      userId: drSmith.id,
      departmentId: cardiology.id,
      bio: "Experienced cardiologist with over 15 years in interventional cardiology. Specializes in complex coronary interventions.",
      qualification: "MD, FACC, Fellowship in Interventional Cardiology",
      consultationFee: 1500,
      hospitalFee: 500,
      isAvailable: true,
    },
  });

  await prisma.employee_specializations.create({
    data: {
      employeeId: drSmithEmployee.id,
      specializationId: interventionalCardiology.id,
    },
  });

  // Dr. Johnson - Orthopedic Surgeon
  const drJohnson = await prisma.users.create({
    data: {
      name: "Dr. Sarah Johnson",
      email: "dr.johnson@hospital.com",
      emailVerified: true,
      phone: "+1234567892",
      isActive: true,
    },
  });

  await prisma.accounts.create({
    data: {
      userId: drJohnson.id,
      accountId: drJohnson.email,
      providerId: "credential",
      password: hashedPassword,
    },
  });

  await prisma.user_roles.create({
    data: {
      userId: drJohnson.id,
      roleId: doctorRole.id,
    },
  });

  const drJohnsonEmployee = await prisma.employees.create({
    data: {
      userId: drJohnson.id,
      departmentId: orthopedics.id,
      bio: "Board-certified orthopedic surgeon specializing in sports medicine and arthroscopic surgery.",
      qualification: "MD, FAAOS, Sports Medicine Fellowship",
      consultationFee: 1200,
      hospitalFee: 400,
      isAvailable: true,
    },
  });

  await prisma.employee_specializations.create({
    data: {
      employeeId: drJohnsonEmployee.id,
      specializationId: sportsMedicine.id,
    },
  });

  // Dr. Brown - Pediatrician
  const drBrown = await prisma.users.create({
    data: {
      name: "Dr. Emily Brown",
      email: "dr.brown@hospital.com",
      emailVerified: true,
      phone: "+1234567893",
      isActive: true,
    },
  });

  await prisma.accounts.create({
    data: {
      userId: drBrown.id,
      accountId: drBrown.email,
      providerId: "credential",
      password: hashedPassword,
    },
  });

  await prisma.user_roles.create({
    data: {
      userId: drBrown.id,
      roleId: doctorRole.id,
    },
  });

  const drBrownEmployee = await prisma.employees.create({
    data: {
      userId: drBrown.id,
      departmentId: pediatrics.id,
      bio: "Compassionate pediatrician dedicated to providing comprehensive care for children from infancy through adolescence.",
      qualification: "MD, FAAP, Board Certified Pediatrician",
      consultationFee: 1000,
      hospitalFee: 300,
      isAvailable: true,
    },
  });

  await prisma.employee_specializations.create({
    data: {
      employeeId: drBrownEmployee.id,
      specializationId: generalPediatrics.id,
    },
  });

  // Receptionist
  const receptionist = await prisma.users.create({
    data: {
      name: "Jane Receptionist",
      email: "reception@hospital.com",
      emailVerified: true,
      phone: "+1234567894",
      isActive: true,
    },
  });

  await prisma.accounts.create({
    data: {
      userId: receptionist.id,
      accountId: receptionist.email,
      providerId: "credential",
      password: hashedPassword,
    },
  });

  await prisma.user_roles.create({
    data: {
      userId: receptionist.id,
      roleId: receptionistRole.id,
    },
  });

  // Lab Technician
  const labTech = await prisma.users.create({
    data: {
      name: "Mike Lab Tech",
      email: "lab@hospital.com",
      emailVerified: true,
      phone: "+1234567895",
      isActive: true,
    },
  });

  await prisma.accounts.create({
    data: {
      userId: labTech.id,
      accountId: labTech.email,
      providerId: "credential",
      password: hashedPassword,
    },
  });

  await prisma.user_roles.create({
    data: {
      userId: labTech.id,
      roleId: labTechRole.id,
    },
  });

  const labTechEmployee = await prisma.employees.create({
    data: {
      userId: labTech.id,
      departmentId: laboratory.id,
      bio: "Experienced clinical laboratory technician",
      qualification: "BS in Medical Technology, ASCP Certified",
      isAvailable: true,
    },
  });

  await prisma.employee_specializations.create({
    data: {
      employeeId: labTechEmployee.id,
      specializationId: clinicalPathology.id,
    },
  });

  // 7. Create Patients
  console.log("🏥 Creating patients...");
  const currentYear = new Date().getFullYear().toString().slice(-2);

  await prisma.patients.create({
    data: {
      patientId: `PID${currentYear}-000001`,
      name: "Alice Williams",
      age: 45,
      phone: "+1234560001",
      gender: Gender.FEMALE,
      bloodGroup: BloodGroup.A_POSITIVE,
      email: "alice@email.com",
      address: "123 Main St, City",
      notes: "Regular patient with hypertension",
      initiatedBy: adminUser.id, // Audit: Admin registered patient
      isActive: true,
    },
  });

  await prisma.patients.create({
    data: {
      patientId: `PID${currentYear}-000002`,
      name: "Bob Martinez",
      age: 32,
      phone: "+1234560002",
      gender: Gender.MALE,
      bloodGroup: BloodGroup.O_POSITIVE,
      email: "bob@email.com",
      address: "456 Oak Ave, City",
      notes: "Athlete, previous knee injury",
      initiatedBy: adminUser.id, // Audit: Admin registered patient
      isActive: true,
    },
  });

  await prisma.patients.create({
    data: {
      patientId: `PID${currentYear}-000003`,
      name: "Carol Davis",
      age: 8,
      phone: "+1234560003",
      gender: Gender.FEMALE,
      bloodGroup: BloodGroup.B_POSITIVE,
      email: "carol.parent@email.com",
      address: "789 Pine Rd, City",
      notes: "Mild allergies to peanuts",
      initiatedBy: adminUser.id,
      isActive: true,
    },
  });

  await prisma.patients.create({
    data: {
      patientId: `PID${currentYear}-000004`,
      name: "David Chen",
      age: 58,
      phone: "+1234560004",
      gender: Gender.MALE,
      bloodGroup: BloodGroup.AB_POSITIVE,
      email: "david@email.com",
      address: "321 Elm St, City",
      notes: "Diabetic patient, regular check-ups",
      initiatedBy: adminUser.id,
      isActive: true,
    },
  });

  await prisma.patients.create({
    data: {
      patientId: `PID${currentYear}-000005`,
      name: "Eva Thompson",
      age: 29,
      phone: "+1234560005",
      gender: Gender.FEMALE,
      bloodGroup: BloodGroup.O_NEGATIVE,
      email: "eva@email.com",
      address: "654 Maple Dr, City",
      initiatedBy: adminUser.id,
      isActive: true,
    },
  });

  // 8. Create Labs
  console.log("🔬 Creating labs...");
  const pathologyLab = await prisma.labs.create({
    data: {
      name: "Pathology Lab",
      code: "PATH",
      departmentId: laboratory.id,
      description: "Blood tests and tissue analysis",
      isActive: true,
    },
  });

  const radiologyLab = await prisma.labs.create({
    data: {
      name: "Radiology Department",
      code: "XRAY",
      departmentId: radiology.id,
      description: "X-Ray, CT, and MRI imaging",
      isActive: true,
    },
  });

  // 9. Create Test Types
  console.log("🧪 Creating test types...");
  await prisma.test_types.create({
    data: {
      name: "Complete Blood Count (CBC)",
      code: "CBC",
      labId: pathologyLab.id,
      price: 500,
      description: "Comprehensive blood cell analysis",
      isActive: true,
    },
  });

  await prisma.test_types.create({
    data: {
      name: "Lipid Profile",
      code: "LIPID",
      labId: pathologyLab.id,
      price: 800,
      description: "Cholesterol and triglycerides test",
      isActive: true,
    },
  });

  await prisma.test_types.create({
    data: {
      name: "Blood Glucose (Fasting)",
      code: "FBS",
      labId: pathologyLab.id,
      price: 300,
      description: "Fasting blood sugar test",
      isActive: true,
    },
  });

  await prisma.test_types.create({
    data: {
      name: "Chest X-Ray",
      code: "CXR",
      labId: radiologyLab.id,
      price: 1200,
      description: "Chest radiograph",
      isActive: true,
    },
  });

  // 10. Create Medicine Instructions
  console.log("💊 Creating medicine instructions...");
  await prisma.medicine_instructions.create({
    data: {
      name: "1+0+1 (After meal)",
      description: "Morning and night after meals",
      isActive: true,
    },
  });

  await prisma.medicine_instructions.create({
    data: {
      name: "1+1+1 (Before meal)",
      description: "Three times daily before meals",
      isActive: true,
    },
  });

  await prisma.medicine_instructions.create({
    data: {
      name: "0+0+1 (Before sleep)",
      description: "Once at night before sleep",
      isActive: true,
    },
  });

  // 11. Create Medicines
  console.log("💊 Creating medicines...");
  await prisma.medicines.create({
    data: {
      name: "Paracetamol",
      genericName: "Acetaminophen",
      type: "Tablet",
      manufacturer: "PharmaCo",
      strength: "500mg",
      price: 2,
      stock: 1000,
      minStock: 100,
      isActive: true,
    },
  });

  await prisma.medicines.create({
    data: {
      name: "Amoxicillin",
      genericName: "Amoxicillin",
      type: "Capsule",
      manufacturer: "MediCorp",
      strength: "250mg",
      price: 5,
      stock: 500,
      minStock: 50,
      isActive: true,
    },
  });

  await prisma.medicines.create({
    data: {
      name: "Metformin",
      genericName: "Metformin HCl",
      type: "Tablet",
      manufacturer: "DiabetesCare",
      strength: "500mg",
      price: 3,
      stock: 800,
      minStock: 100,
      isActive: true,
    },
  });

  // 12. Create Settings
  console.log("⚙️ Creating settings...");
  await prisma.settings.create({
    data: {
      key: "hospital_name",
      value: "City General Hospital",
      type: "string",
      isPublic: true,
    },
  });

  await prisma.settings.create({
    data: {
      key: "hospital_address",
      value: "123 Healthcare Blvd, Medical City, MC 12345",
      type: "string",
      isPublic: true,
    },
  });

  await prisma.settings.create({
    data: {
      key: "hospital_phone",
      value: "+1-800-HOSPITAL",
      type: "string",
      isPublic: true,
    },
  });

  await prisma.settings.create({
    data: {
      key: "hospital_email",
      value: "info@cityhospital.com",
      type: "string",
      isPublic: true,
    },
  });

  await prisma.settings.create({
    data: {
      key: "default_consultation_fee",
      value: "1000",
      type: "number",
      isPublic: false,
    },
  });

  await prisma.settings.create({
    data: {
      key: "tax_percentage",
      value: "0",
      type: "number",
      isPublic: false,
    },
  });

  // 13. Create Ledger Accounts
  console.log("💰 Creating ledger accounts...");
  await prisma.ledger_accounts.create({
    data: {
      name: "Cash Account",
      accountType: "cash",
      balance: 0,
      isActive: true,
    },
  });

  await prisma.ledger_accounts.create({
    data: {
      name: "Bank Account - Main",
      accountType: "bank",
      balance: 0,
      isActive: true,
    },
  });

  await prisma.ledger_accounts.create({
    data: {
      name: "Revenue Account",
      accountType: "revenue",
      balance: 0,
      isActive: true,
    },
  });

  // 14. Create Sample Appointments
  console.log("📅 Creating sample appointments...");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Get all patients and doctors for appointments
  const patients = await prisma.patients.findMany({
    where: { isActive: true },
  });

  const doctorEmployees = await prisma.employees.findMany({
    where: {
      consultationFee: { not: null },
      isAvailable: true,
    },
    include: { user: true },
  });

  // Create appointments for today
  let serialCounter = 1;

  // Use the first doctor as the assigner for all appointments
  const assignerEmployee = doctorEmployees[0];

  for (const doctor of doctorEmployees) {
    // Create 3-5 appointments per doctor
    const appointmentCount = Math.floor(Math.random() * 3) + 3;

    for (let i = 0; i < appointmentCount; i++) {
      const patient = patients[Math.floor(Math.random() * patients.length)];
      const appointmentHour = 9 + Math.floor(Math.random() * 8); // 9 AM to 5 PM
      const appointmentMinute = Math.floor(Math.random() * 60);

      const appointmentDate = new Date(today);
      appointmentDate.setHours(appointmentHour, appointmentMinute, 0, 0);

      const statusOptions = ["WAITING", "IN_CONSULTATION", "COMPLETED"];
      const status =
        statusOptions[Math.floor(Math.random() * statusOptions.length)];

      const appointmentTypeOptions = ["NEW", "FOLLOWUP"];
      const appointmentType =
        appointmentTypeOptions[
          Math.floor(Math.random() * appointmentTypeOptions.length)
        ];

      const appointment = await prisma.appointments.create({
        data: {
          patientId: patient.id,
          doctorId: doctor.id,
          initiatedBy: assignerEmployee.userId, // Audit: User who created
          appointmentType: appointmentType as "NEW" | "FOLLOWUP",
          appointmentReason: "Regular checkup",
          diagnosis: null,
          appointmentDate,
          appointmentMonth: format(appointmentDate, "yyyy-MM"),
          serialNumber: serialCounter++,
          queuePosition: serialCounter - 1,
          status: status as "WAITING" | "IN_CONSULTATION" | "COMPLETED",
        },
      });

      // Create bill for this appointment
      const consultationFee = doctor.consultationFee || 500;
      const hospitalFee = doctor.hospitalFee || 100;
      const totalAmount = consultationFee + hospitalFee;

      // Determine bill status based on appointment status
      let billStatus: "PENDING" | "PARTIAL" | "PAID" = "PENDING";
      let paidAmount = 0;

      if (status === "COMPLETED") {
        // 70% chance of being fully paid, 20% partial, 10% pending
        const rand = Math.random();
        if (rand < 0.7) {
          billStatus = "PAID";
          paidAmount = totalAmount;
        } else if (rand < 0.9) {
          billStatus = "PARTIAL";
          paidAmount = Math.floor(totalAmount * 0.5); // 50% paid
        }
      } else if (status === "IN_CONSULTATION") {
        // 50% chance of being partially paid
        if (Math.random() < 0.5) {
          billStatus = "PARTIAL";
          paidAmount = Math.floor(totalAmount * 0.5);
        }
      }

      const dueAmount = totalAmount - paidAmount;

      const bill = await prisma.bills.create({
        data: {
          billNumber: `BILL-${format(appointmentDate, "yyyyMMdd")}-${serialCounter.toString().padStart(4, "0")}`,
          billableType: BillableType.APPOINTMENT,
          billableId: appointment.id,
          totalAmount,
          paidAmount,
          dueAmount,
          status: billStatus,
          billingDate: appointmentDate,
          initiatedBy: assignerEmployee.userId, // Audit: User who created bill
          billItems: {
            create: [
              {
                itemableType: "consultation",
                itemableId: appointment.id,
                itemName: "Consultation Fee",
                quantity: 1,
                unitPrice: consultationFee,
                total: consultationFee,
              },
              {
                itemableType: "service",
                itemableId: appointment.id,
                itemName: "Hospital Fee",
                quantity: 1,
                unitPrice: hospitalFee,
                total: hospitalFee,
              },
            ],
          },
        },
      });

      // Create payment records if bill is paid/partial
      if (paidAmount > 0) {
        const paymentMethods = await prisma.payment_methods.findMany({
          where: { isActive: true },
        });
        const randomPaymentMethod =
          paymentMethods[Math.floor(Math.random() * paymentMethods.length)];

        await prisma.payments.create({
          data: {
            billId: bill.id,
            amount: paidAmount,
            paymentMethod: randomPaymentMethod.name,
            initiatedBy: assignerEmployee.userId,
            status: "success",
            paymentDate: appointmentDate,
          },
        });
      }
    }
  }

  console.log("💰 Created bills for all appointments");

  console.log("✅ Seeding completed successfully!");
  console.log("\n📋 Login Credentials:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("Admin:");
  console.log("  Email: admin@hospital.com");
  console.log("  Password: password123");
  console.log("\nDoctors:");
  console.log("  Email: dr.smith@hospital.com (Cardiology)");
  console.log("  Email: dr.johnson@hospital.com (Orthopedics)");
  console.log("  Email: dr.brown@hospital.com (Pediatrics)");
  console.log("  Password: password123 (for all)");
  console.log("\nReceptionist:");
  console.log("  Email: reception@hospital.com");
  console.log("  Password: password123");
  console.log("\nLab Technician:");
  console.log("  Email: lab@hospital.com");
  console.log("  Password: password123");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error("❌ Error during seeding:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
