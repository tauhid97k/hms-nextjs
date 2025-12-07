import type { Prisma } from "../prisma/generated/client";

// Meta Data
export type MetaData = {
  page: number;
  limit: number;
  total: number;
};

// Paginated Data
export type PaginatedData<TData> = {
  data: TData[];
  meta: MetaData;
};

// Category
export type Category = {
  id: string;
  title: string;
  description: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
};

// Department
export type Department = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
};

// Patient
export type Patient = {
  id: string;
  patientId: string;
  name: string;
  age: number;
  phone: string;
  gender: "MALE" | "FEMALE" | "OTHER" | null;
  address: string | null;
  bloodGroup:
    | "A_POSITIVE"
    | "A_NEGATIVE"
    | "B_POSITIVE"
    | "B_NEGATIVE"
    | "AB_POSITIVE"
    | "AB_NEGATIVE"
    | "O_POSITIVE"
    | "O_NEGATIVE"
    | null;
  email: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
};

// Specialization
export type Specialization = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  _count?: {
    employeeSpecializations: number;
  };
};

// Employee (Doctor, Nurse, Technician, etc.)
export type Employee = {
  id: string;
  userId: string;
  departmentId: string | null;
  bio: string | null;
  qualification: string | null;
  experiences: Prisma.JsonValue | null; // JSON
  certificates: Prisma.JsonValue | null; // JSON
  documents: Prisma.JsonValue | null; // JSON
  consultationFee: number | null;
  hospitalFee: number | null;
  isAvailable: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  user?: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatar: string | null;
    isActive: boolean;
  };
  department?: {
    id: string;
    name: string;
    code: string;
  } | null;
  employeeSpecializations?: Array<{
    id: string;
    employeeId: string;
    specializationId: string;
    specialization: {
      id: string;
      name: string;
      code: string;
    };
  }>;
  _count?: {
    doctorAppointments: number;
  };
};

// Doctor (alias for Employee for backward compatibility)
export type Doctor = Employee;

// Payment Method
export type PaymentMethod = {
  id: string;
  name: string;
  isActive: boolean;
};

// Bill Item
export type BillItem = {
  id: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
};

// Payment
export type Payment = {
  id: string;
  amount: number;
  paymentMethod: string;
  paymentDate: Date | string;
  status: string;
  initiatedByUser?: {
    name: string;
  };
};

// Bill with Details (for invoice modal)
export type BillWithDetails = {
  id: string;
  billNumber: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  status: string;
  patient: {
    id: string;
    name: string;
    patientId: string;
    phone: string;
  };
  appointment?: {
    id: string;
    serialNumber: number;
    queuePosition: number;
    appointmentDate: Date | string;
    status: string;
    doctor: {
      id: string;
      user: {
        name: string;
      };
    };
  } | null;
  billItems: BillItem[];
  payments: Payment[];
};

// Bill
export type Bill = {
  id: string;
  billNumber: string;
  billableType: string;
  billableId: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  discount: number;
  status: "PENDING" | "PARTIAL" | "PAID" | "REFUNDED" | "CANCELLED";
  billingDate: string | Date;
  dueDate: string | Date | null;
  notes: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  billItems?: Array<{
    id: string;
    itemableType: string;
    itemableId: string;
    itemName: string;
    quantity: number;
    unitPrice: number;
    discount: number;
    total: number;
    notes: string | null;
  }>;
  payments?: Array<{
    id: string;
    amount: number;
    paymentMethod: string;
    paymentDate: string | Date;
    transactionId: string | null;
  }>;
};

// Medicine
export type Medicine = {
  id: string;
  name: string;
  genericName: string | null;
  type: string | null;
  manufacturer: string | null;
  strength: string | null;
  price: number | null;
  stock: number | null;
  minStock: number | null;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
};

// Medicine Instruction
export type MedicineInstruction = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
};

// Prescription Item
export type PrescriptionItem = {
  id: string;
  prescriptionId: string;
  medicineId: string;
  instructionId: string | null;
  duration: string | null;
  notes: string | null;
  isOptional: boolean;
  medicine?: Medicine;
  instruction?: MedicineInstruction | null;
};

// Prescription Test Status
export type PrescriptionTestStatus =
  | "PENDING"
  | "ORDERED"
  | "DECLINED"
  | "CANCELLED";

// Prescription Test
export type PrescriptionTest = {
  id: string;
  prescriptionId: string;
  testTypeId: string;
  notes: string | null;
  isOptional: boolean;
  status: string; // PENDING, ORDERED, DECLINED, CANCELLED
  createdAt: string | Date;
  testType?: TestType;
};

// Prescription
export type Prescription = {
  id: string;
  prescriptionId: string | null;
  appointmentId: string;
  doctorId: string;
  notes: string | null;
  followUpDate: string | Date | null;
  needsHospitalization: boolean;
  hospitalizationNotes: string | null;
  createdAt: string | Date;
  items?: PrescriptionItem[];
  tests?: PrescriptionTest[];
  doctor?: Employee;
};

// Appointment data for prescription dialog
export type AppointmentForPrescription = {
  id: string;
  appointmentDate: string | Date;
  appointmentType: "NEW" | "FOLLOWUP";
  serialNumber: number;
  patient: {
    id: string;
    name: string;
    age: number;
    gender: "MALE" | "FEMALE" | "OTHER" | null;
    patientId: string;
  };
  doctor: {
    id: string;
    user?: {
      id?: string;
      name: string;
      email?: string;
      avatar?: string | null;
    } | null;
  };
};

// Appointment table row (for appointments list view)
export type AppointmentTableRow = {
  id: string;
  serialNumber: number;
  queuePosition: number;
  status: "WAITING" | "IN_CONSULTATION" | "COMPLETED" | "CANCELLED";
  appointmentType: "NEW" | "FOLLOWUP";
  appointmentDate: Date;
  patient: {
    id: string;
    patientId: string;
    name: string;
    age: number;
    gender: "MALE" | "FEMALE" | "OTHER" | null;
    phone: string;
  };
  doctor: {
    id: string;
    user?: {
      id: string;
      name: string;
      email: string;
      avatar?: string | null;
    } | null;
    department?: {
      id: string;
      name: string;
    } | null;
  };
};

// Queue appointment for real-time streaming
export type QueueAppointment = {
  id: string;
  serialNumber: number;
  queuePosition: number;
  status: "WAITING" | "IN_CONSULTATION" | "COMPLETED" | "CANCELLED";
  appointmentType: "NEW" | "FOLLOWUP";
  appointmentReason: string | null;
  appointmentDate: Date;
  patient: {
    id: string;
    patientId: string;
    name: string;
    age: number;
    gender: "MALE" | "FEMALE" | "OTHER" | null;
    phone: string;
  };
  doctor: {
    id: string;
    user: {
      name: string;
      email: string;
    };
  };
  initiatedByUser: {
    id: string;
    user: {
      name: string;
    };
  };
};

// Lab (simple version for dropdowns)
export type Lab = {
  id: string;
  name: string;
  code: string;
};

// Lab (full version with all fields)
export type LabFull = Lab & {
  description: string | null;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
};

// Test Type
export type TestType = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  price: number;
  labId: string | null;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
};

// Test Type with Lab relation (for table views)
export type TestTableRow = TestType & {
  lab?: {
    id: string;
    name: string;
  } | null;
};

// Billable types enum
export type BillableType = "APPOINTMENT" | "TEST" | "HOSPITALIZATION";

// Bill with Context (for invoice modals - from getBillWithContext endpoint)
export type BillWithContext = {
  bill: {
    id: string;
    billNumber: string;
    billableType: BillableType;
    billableId: string;
    totalAmount: number;
    paidAmount: number;
    dueAmount: number;
    discount: number;
    status: string;
    billingDate: Date | string;
    billItems: Array<{
      id: string;
      itemName: string;
      quantity: number;
      unitPrice: number;
      total: number;
    }>;
    payments: Array<{
      id: string;
      amount: number;
      paymentMethod: string;
      paymentDate: Date | string;
    }>;
  };
  context: {
    patient: { id: string; patientId: string; name: string; phone: string };
    doctor: { id: string; name: string } | null;
    appointment: {
      id: string;
      appointmentDate: Date;
      appointmentReason: string | null;
    } | null;
    referenceNumber: string;
    referenceDate: Date | string;
  };
};

// ============================================
// Test Template Types
// ============================================

// Column definition for table sections
export type TemplateColumn = {
  id: string;
  key: string; // "parameter", "result", "unit", "range"
  label: string; // "Parameter", "Result", "Unit", "Normal Range"
  width?: string; // "40%", "20%", etc.
  editable: boolean; // Only "result" column is typically editable
};

// Row definition for table sections
export type TemplateRow = {
  id: string;
  cells: Record<string, string>; // { parameter: "Hemoglobin", unit: "g/dL", range: "12-16" }
};

// Table section - for parameter tables
export type TableSection = {
  type: "table";
  id: string;
  title?: string; // "Hematology", "Differential Count"
  columns: TemplateColumn[];
  rows: TemplateRow[];
};

// Text section - for remarks, comments, etc.
export type TextSection = {
  type: "text";
  id: string;
  label: string; // "Remarks", "Doctor's Comments"
  placeholder?: string;
  rows?: number; // textarea rows
};

// Union type for all section types
export type TemplateSection = TableSection | TextSection;

// The complete template content structure
export type TemplateContent = {
  sections: TemplateSection[];
};

// Test Template (from database)
export type TestTemplate = {
  id: string;
  testTypeId: string;
  name: string;
  content: TemplateContent;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  testType?: {
    id: string;
    name: string;
    code: string;
  };
};

// Test Template with count (for grouped view)
export type TestTypeWithTemplates = {
  id: string;
  name: string;
  code: string;
  labId: string | null;
  lab?: { id: string; name: string } | null;
  templateCount: number;
  defaultTemplate: string | null; // Name of default template
  templates: TestTemplate[];
};

// Result data structure (filled values)
export type TemplateResultData = {
  [sectionId: string]: {
    [rowIdOrFieldId: string]: string;
  };
};

// Test Result (from database)
export type TestResult = {
  id: string;
  testOrderId: string;
  templateId: string;
  initiatedBy: string;
  resultData: TemplateResultData;
  status: string;
  reviewedBy: string | null;
  reviewNotes: string | null;
  completedAt: string | Date | null;
  releasedAt: string | Date | null;
  deliveredAt: string | Date | null;
  deliveredTo: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  template?: {
    id: string;
    name: string;
    content: TemplateContent;
  };
  testOrder?: {
    id: string;
    testType: {
      id: string;
      name: string;
      code: string;
    };
  };
  initiatedByUser?: { id: string; name: string };
  reviewedByUser?: { id: string; name: string } | null;
};

// Permission
export type Permission = {
  id: string;
  name: string;
  slug: string;
  module: string;
  description: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
};

// Role
export type Role = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  rolePermissions?: {
    id: string;
    permission: Permission;
  }[];
  _count?: {
    userRoles: number;
  };
};

// User with roles (for admin management)
export type UserWithRoles = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  isActive: boolean;
  createdAt: string | Date;
  userRoles: {
    id: string;
    role: {
      id: string;
      name: string;
      slug: string;
    };
  }[];
};
