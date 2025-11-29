# 📋 PLAN 2: Test Orders & Polymorphic Billing

**Last Updated:** November 30, 2025  
**Status:** ✅ Completed (Foundation)

> **Note:** This plan covers the foundation. See `PLAN_4_TEST_WORKFLOW.md` for UX improvements and lab workflow.

---

## 🎯 Objective

Implement a complete test ordering system with polymorphic billing:

- Unique prescription IDs for searchability
- Receptionist/Accountant can create test orders from prescriptions
- Track which prescribed tests were ordered vs declined
- Support multiple test order sessions per prescription
- Polymorphic billing system that supports different billable types

---

## 🏗️ Architecture Overview

### Polymorphic Billing System

The billing system uses a **polymorphic pattern** where bills can be associated with different entity types:

```
bills table:
├── billableType: "APPOINTMENT" | "TEST" | "HOSPITALIZATION"
└── billableId: ID of the associated entity
```

**Key Design Decisions:**

1. **No unique constraint** on `(billableType, billableId)` - allows multiple bills per prescription
2. **TEST bills** link to `prescriptions.id` (not prescription_tests)
3. **APPOINTMENT bills** link to `appointments.id`
4. **HOSPITALIZATION bills** (future) will link to hospitalization records

### Data Flow

```
Prescription (PRS25-000001)
├── prescription_tests (PENDING/ORDERED/DECLINED)
│   ├── Test A → status: ORDERED → test_order → Bill #1
│   ├── Test B → status: ORDERED → test_order → Bill #1
│   └── Test C → status: DECLINED (patient skipped)
│
└── Later visit (same prescription):
    └── Test C → status: ORDERED → test_order → Bill #2
```

---

## 📊 Database Schema

### Bills Table (Polymorphic)

```prisma
model bills {
  id           String     @id @default(ulid())
  billNumber   String     @unique  // BILL25-000001
  billableType String     // "APPOINTMENT" | "TEST" | "HOSPITALIZATION"
  billableId   String     // ID of the associated entity
  totalAmount  Float      @default(0)
  discount     Float      @default(0)
  paidAmount   Float      @default(0)
  dueAmount    Float      @default(0)
  status       BillStatus @default(PENDING)
  billingDate  DateTime   @default(now())
  initiatedBy  String
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  // Relations
  billItems       bill_items[]
  payments        payments[]
  testOrders      test_orders[]
  initiatedByUser users @relation(...)

  @@index([billableType, billableId])  // Index, NOT unique constraint
}
```

### Prescription Tests Table

```prisma
model prescription_tests {
  id             String   @id @default(ulid())
  prescriptionId String
  testTypeId     String
  notes          String?
  isOptional     Boolean  @default(false)
  status         String   @default("PENDING")  // PENDING, ORDERED, DECLINED
  createdAt      DateTime @default(now())

  // Relations
  prescription prescriptions @relation(...)
  testType     test_types    @relation(...)
  testOrder    test_orders?  // One-to-one: when ordered
}
```

**Status Flow:**

- `PENDING` - Initial state, test can be ordered
- `ORDERED` - Test order created, linked to test_order
- `DECLINED` - Patient skipped this test (can be re-ordered later)

### Test Orders Table

```prisma
model test_orders {
  id                 String     @id @default(ulid())
  prescriptionTestId String?    @unique  // Link to prescription_tests
  prescriptionId     String?    // Direct link to prescription
  appointmentId      String     // Appointment context
  testTypeId         String
  billId             String?    // Link to bill
  initiatedBy        String
  status             TestStatus @default(ORDERED)
  priority           String     @default("normal")
  createdAt          DateTime   @default(now())
  updatedAt          DateTime   @updatedAt

  // Relations
  prescriptionTest prescription_tests? @relation(...)
  prescription     prescriptions?      @relation(...)
  appointment      appointments        @relation(...)
  testType         test_types          @relation(...)
  bill             bills?              @relation(...)
  result           test_results?
}
```

---

## 🔄 Test Order Creation Flow

### Router: `createTestOrdersFromPrescription`

```typescript
// Input
{
  prescriptionId: string,  // Prescription ULID
  testIds: string[]        // prescription_tests IDs to order
}

// Process (in transaction)
1. Validate prescription exists
2. Validate all testIds belong to prescription
3. Check tests are PENDING or DECLINED (not already ORDERED)
4. Create bill (billableType: "TEST", billableId: prescription.id)
5. For each selected test:
   - Create test_order linked to prescription_test
   - Create bill_item for the test
   - Update prescription_test status to ORDERED
6. For non-selected PENDING tests:
   - Update status to DECLINED (can be ordered later)
7. Return { orderedCount, declinedCount, bill }
```

### Key Behaviors

1. **Multiple Sessions:** Same prescription can have multiple test order sessions
2. **DECLINED Recovery:** DECLINED tests appear in the modal and can be ordered later
3. **Bill Per Session:** Each order session creates a new bill
4. **No Re-ordering:** ORDERED tests cannot be ordered again (unique constraint)

---

## 🎨 UI Components

### Test Orders Table (`/dashboard/test-orders`)

Displays test orders grouped by bill:

| Column       | Description                          |
| ------------ | ------------------------------------ |
| Order #      | Bill number (BILL25-000001)          |
| Patient      | Patient name + ID                    |
| Prescription | Prescription ID (PRS25-000001)       |
| Tests        | Count badge                          |
| Doctor       | Prescribing doctor                   |
| Amount       | Total + Due amount                   |
| Status       | PENDING/PARTIAL/PAID                 |
| Actions      | View (test details), Invoice (modal) |

### Create Test Order Modal

1. **Search:** AdvancedSelect to search prescriptions by ID/patient name
2. **Display:** Prescription info, patient, doctor, date
3. **Tests List:** Checkboxes for PENDING and DECLINED tests
4. **Badges:** "Optional" for optional tests, "Previously Skipped" for DECLINED
5. **Summary:** Selected count + total price
6. **Submit:** Creates test orders + bill

### Patient Invoice Modal

Generic invoice modal that works with any billable type:

```typescript
type PatientInvoiceModalProps = {
  // Option 1: Direct bill ID (preferred for test orders)
  billId?: string;
  // Option 2: Lookup by billable entity (for appointments)
  billableType?: "APPOINTMENT" | "TEST" | "HOSPITALIZATION";
  billableId?: string;
  paymentMethods: PaymentMethod[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};
```

**Endpoints Used:**

- `bills.getWithContextById(billId)` - Fetch by bill ID directly
- `bills.getWithContext({ billableType, billableId })` - Fetch by entity

---

## 📝 Router Endpoints

### Test Orders Router (`router/testOrders.ts`)

| Endpoint                 | Method | Description                         |
| ------------------------ | ------ | ----------------------------------- |
| `createFromPrescription` | POST   | Create test orders from Rx          |
| `getGrouped`             | GET    | Get test orders grouped by bill     |
| `getByBill`              | GET    | Get test orders for a specific bill |
| `updateStatus`           | PATCH  | Update test order status            |

### Bills Router (`router/bills.ts`)

| Endpoint             | Method | Description                           |
| -------------------- | ------ | ------------------------------------- |
| `getAll`             | GET    | List all bills with pagination        |
| `getOne`             | GET    | Get bill by ID                        |
| `getWithContext`     | GET    | Get bill + context by billable entity |
| `getWithContextById` | GET    | Get bill + context by bill ID         |
| `updateStatus`       | PATCH  | Update bill status                    |

### Prescriptions Router (`router/prescriptions.ts`)

| Endpoint          | Method | Description                             |
| ----------------- | ------ | --------------------------------------- |
| `searchForSelect` | GET    | Search Rx for test order modal          |
| `forTestOrder`    | GET    | Get Rx with PENDING/DECLINED tests only |

---

## 🔧 Key Implementation Details

### 1. Available Tests Query

When fetching prescription for test order modal, only return PENDING and DECLINED tests:

```typescript
tests: {
  where: { status: { in: ["PENDING", "DECLINED"] } },
  include: { testType: true }
}
```

### 2. Bill Context Resolution

The `getBillWithContextById` endpoint resolves context based on `billableType`:

```typescript
if (bill.billableType === "APPOINTMENT") {
  // Fetch appointment → patient, doctor
} else if (bill.billableType === "TEST") {
  // Fetch prescription → appointment → patient, doctor
}
```

### 3. Grouped Test Orders Query

The `getGrouped` endpoint returns test orders grouped by bill with:

- Bill info (number, status, amounts)
- Patient info (from prescription → appointment → patient)
- Doctor info (from prescription → appointment → doctor)
- Test count and names
- Both `billableId` (for invoice) and `prescriptionId` (for display)

---

## ✅ Completed Tasks

- [x] Polymorphic billing schema (billableType/billableId)
- [x] Prescription ID generation (PRS25-000001)
- [x] Hospitalization recommendation fields
- [x] prescription_tests status tracking
- [x] Test order creation from prescription
- [x] Multiple bills per prescription support
- [x] DECLINED test recovery (can order later)
- [x] Test orders table with grouped view
- [x] Create test order modal with search
- [x] Patient invoice modal (generic, supports billId)
- [x] View test order details modal

---

## 📚 Related Files

- `router/testOrders.ts` - Test order CRUD operations
- `router/bills.ts` - Billing operations with polymorphic support
- `router/prescriptions.ts` - Prescription search and retrieval
- `app/dashboard/test-orders/` - Test orders page and components
- `components/composables/patient-invoice-modal.tsx` - Generic invoice modal
- `lib/dataTypes.ts` - Shared type definitions

---

**Previous:** See `PLAN_1_COMPLETED.md` for completed features.  
**Next:** See `PLAN_4_TEST_WORKFLOW.md` for UX improvements and lab workflow.  
**Also:** See `PLAN_3_FUTURE.md` for other future enhancements.
