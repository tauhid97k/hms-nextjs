# 📋 PLAN 2: Test Orders from Prescription

**Last Updated:** November 25, 2025  
**Status:** ✅ Completed

---

## 🎯 Objective

Enable ordering tests directly from prescriptions, allowing:

- Unique prescription IDs for searchability
- Receptionist/Accountant to create test orders from prescriptions
- Tracking which prescribed tests were actually ordered
- Hospitalization recommendations in prescriptions

---

## 📊 Current State Analysis

### What Exists:

1. **Prescriptions** - Created during consultation with:
   - `prescription_items` (medicines with `isOptional` flag)
   - `prescription_tests` (recommended tests with `isOptional` flag)
   - **No unique searchable ID** (only internal ULID)

2. **Test Orders** (`test_orders`) - Exists but:
   - Linked directly to `appointmentId`
   - **No link to `prescription_tests`**
   - Cannot track which prescribed test was actually ordered

### The Gap:

- No traceability: `Prescription → Test Order → Test Result`
- Cannot answer: "Which tests from prescription X were actually done?"
- Cannot track patient compliance with doctor's recommendations

---

## 🔄 Patient Journey Flow (Target)

```
Patient Visit
     ↓
Appointment Created (Auto-bill for consultation)
     ↓
Doctor Consultation (Status: IN_CONSULTATION)
     ↓
Prescription Created (PRS25-000001)
├── Medicines (mandatory/optional)
├── Recommended Tests (mandatory/optional) → status: PENDING
└── Hospitalization recommendation (if needed) → display only
     ↓
Appointment Completed (Status: COMPLETED)
     ↓
Patient goes to Reception/Accounts
     ↓
Search by Prescription ID (PRS25-000001)
     ↓
Create Test Orders from Prescription
├── Select which tests to order (checkboxes)
├── Selected tests → status: ORDERED, create test_orders
├── Unselected tests → status: DECLINED
└── Auto-generate bill for ordered tests
     ↓
Lab processes tests (test_orders status flow)
     ↓
Results linked back to prescription
     ↓
Full journey visible in patient history
```

---

## 📐 Schema Changes

### 1. Update `prescriptions` Table

```prisma
model prescriptions {
  id                   String   @id @default(ulid())
  prescriptionId       String   @unique  // NEW: PRS25-000001
  appointmentId        String   @unique
  doctorId             String
  notes                String?
  followUpDate         DateTime?
  needsHospitalization Boolean  @default(false)  // NEW
  hospitalizationNotes String?  @db.Text         // NEW
  initiatedBy          String
  createdAt            DateTime @default(now())
  updatedAt            DateTime @updatedAt

  // Relations
  appointment     appointments         @relation(...)
  doctor          employees            @relation(...)
  initiatedByUser users                @relation(...)
  items           prescription_items[]
  tests           prescription_tests[]
  testOrders      test_orders[]        // NEW: direct relation

  @@index([prescriptionId])  // NEW: for search
}
```

### 2. Update `prescription_tests` Table

```prisma
model prescription_tests {
  id             String   @id @default(ulid())
  prescriptionId String
  testTypeId     String
  notes          String?
  isOptional     Boolean  @default(false)
  status         String   @default("PENDING")  // NEW: PENDING, ORDERED, DECLINED, CANCELLED
  createdAt      DateTime @default(now())

  // Relations
  prescription   prescriptions @relation(...)
  testType       test_types    @relation(...)
  testOrder      test_orders?  // NEW: link to actual order if created

  @@index([status])  // NEW
}
```

**Status Flow:**

- `PENDING` - Initial state when prescription is created
- `ORDERED` - Test order was created from this
- `DECLINED` - When some tests are ordered but this one wasn't selected
- `CANCELLED` - Changed mind later (via editing)

### 3. Update `test_orders` Table

```prisma
model test_orders {
  id                 String   @id @default(ulid())
  prescriptionTestId String?  @unique  // NEW: link to prescription_tests
  prescriptionId     String?           // NEW: direct link to prescription
  appointmentId      String            // Keep: appointment context
  testTypeId         String
  initiatedBy        String
  status             TestStatus @default(ORDERED)
  priority           String     @default("normal")
  billId             String?
  createdAt          DateTime   @default(now())
  updatedAt          DateTime   @updatedAt

  // Relations
  prescriptionTest   prescription_tests? @relation(...)
  prescription       prescriptions?      @relation(...)
  appointment        appointments        @relation(...)
  testType           test_types          @relation(...)
  initiatedByUser    users               @relation(...)
  result             test_results?
}
```

---

## 🔧 Implementation Tasks

### Phase 1: Schema & ID Generation

- [x] **1.1** Add `prescriptionId` field to prescriptions table
- [x] **1.2** Add `needsHospitalization` and `hospitalizationNotes` fields
- [x] **1.3** Add `status` field to prescription_tests table
- [x] **1.4** Add `prescriptionTestId` and `prescriptionId` to test_orders
- [x] **1.5** Create migration
- [x] **1.6** Implement `generatePrescriptionId()` function

**Prescription ID Format:** `PRS{YY}-{NNNNNN}`

- Example: `PRS25-000001`, `PRS25-000002`
- Same pattern as Patient ID and Bill Number

```typescript
async function generatePrescriptionId(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const yearSuffix = currentYear.toString().slice(-2);
  const prefix = `PRS${yearSuffix}-`;

  return await prisma.$transaction(async (tx) => {
    const lastPrescription = await tx.$queryRaw<Array<{ prescriptionId: string }>>`
      SELECT "prescriptionId"
      FROM prescriptions
      WHERE "prescriptionId" LIKE ${prefix + "%"}
      ORDER BY "prescriptionId" DESC
      FOR UPDATE
      LIMIT 1
    `;

    let nextSequential = 1;
    if (lastPrescription.length > 0) {
      const lastSequential = parseInt(lastPrescription[0].prescriptionId.split("-")[1]);
      nextSequential = lastSequential + 1;
    }

    return `${prefix}${nextSequential.toString().padStart(6, "0")}`;
  });
}
```

### Phase 2: Router Updates

- [x] **2.1** Update `createPrescription` to generate prescription ID
- [x] **2.2** Update `createPrescription` to accept hospitalization fields
- [x] **2.3** Add `searchPrescriptionById` endpoint (search by PRS ID)
- [x] **2.4** Create `createTestOrdersFromPrescription` endpoint

**New Endpoint: Create Test Orders from Prescription**

```typescript
// POST /test-orders/from-prescription
createTestOrdersFromPrescription({
  prescriptionId: string,      // The prescription ULID
  testIds: string[],           // prescription_tests IDs to order
})

// Logic:
// 1. Validate prescription exists
// 2. For each testId in testIds:
//    - Create test_order with prescriptionTestId link
//    - Update prescription_test status to ORDERED
// 3. For remaining prescription_tests not in testIds:
//    - Update status to DECLINED
// 4. Create bill for ordered tests
// 5. Return created test orders
```

### Phase 3: UI Updates

- [x] **3.1** Update Prescription Form
  - Add "Needs Hospitalization" checkbox
  - Add "Hospitalization Notes" textarea (shown when checkbox is checked)
  - Display generated Prescription ID after save

- [x] **3.2** Update Prescription Details Modal
  - Show Prescription ID prominently at top
  - Show hospitalization section with highlighted design (if applicable)
  - Show test status badges (PENDING, ORDERED, DECLINED)

- [x] **3.3** Create "Order Tests from Prescription" Page (`/dashboard/test-orders`)
  - Search by Prescription ID input
  - Display prescription details (patient, doctor, date)
  - Show recommended tests with checkboxes
  - Mark optional tests clearly
  - Show prices and calculate total
  - Submit button to create orders + bill

---

## 🎨 UI Design: Prescription Details Modal

```
┌─────────────────────────────────────────────────────┐
│ Prescription Details                            ✕   │
│ View complete prescription information              │
├─────────────────────────────────────────────────────┤
│ Prescription ID: PRS25-000001                       │  ← Prominent display
│                                                     │
│ Patient                    Doctor                   │
│ Eva Thompson               Dr. John Smith           │
│ PID25-000005 • Age: 29     Cardiology              │
│                                                     │
│ Date                       Follow-up                │
│ 25 Nov 2025                02 Dec 2025             │
├─────────────────────────────────────────────────────┤
│ ⚠️ HOSPITALIZATION RECOMMENDED                      │  ← Highlighted section
│ ┌─────────────────────────────────────────────────┐ │     (amber/yellow bg)
│ │ Patient requires monitoring for cardiac         │ │
│ │ arrhythmia. Recommend 2-3 days observation.     │ │
│ └─────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────┤
│ Medicines                                           │
│ ┌─────────────────────────────────────────────────┐ │
│ │ 1. Amoxicillin 250mg           [Optional]       │ │
│ │    1+0+1 (After meal) • 5 days                  │ │
│ ├─────────────────────────────────────────────────┤ │
│ │ 2. Paracetamol 500mg                            │ │
│ │    1+1+1 (After meal) • 3 days                  │ │
│ └─────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────┤
│ Recommended Tests                                   │
│ ┌─────────────────────────────────────────────────┐ │
│ │ 1. Lipid Profile    [Optional]     ⏳ PENDING   │ │  ← Status badge
│ │    ৳800                                         │ │
│ ├─────────────────────────────────────────────────┤ │
│ │ 2. ECG                             ✅ ORDERED   │ │  ← Green badge
│ │    ৳500                                         │ │
│ ├─────────────────────────────────────────────────┤ │
│ │ 3. Blood Sugar                     ❌ DECLINED  │ │  ← Red badge
│ │    ৳200                                         │ │
│ └─────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────┤
│ Notes                                               │
│ Patient advised to reduce salt intake and exercise  │
│ regularly. Follow up in one week.                   │
└─────────────────────────────────────────────────────┘
```

---

## 🎨 UI Design: Order Tests Page

```
┌─────────────────────────────────────────────────────┐
│ Order Tests from Prescription                       │
├─────────────────────────────────────────────────────┤
│ Search Prescription                                 │
│ ┌─────────────────────────────────────────────────┐ │
│ │ 🔍 Enter Prescription ID (e.g., PRS25-000001)   │ │
│ └─────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────┤
│ Prescription Found                                  │
│                                                     │
│ Patient: Eva Thompson (PID25-000005)               │
│ Doctor: Dr. John Smith                              │
│ Date: 25 Nov 2025                                   │
├─────────────────────────────────────────────────────┤
│ Select Tests to Order                               │
│                                                     │
│ ☑️ Lipid Profile           [Optional]      ৳800    │
│ ☑️ ECG                                     ৳500    │
│ ☐ Blood Sugar              [Optional]      ৳200    │
│                                                     │
│ ─────────────────────────────────────────────────── │
│ Selected: 2 tests              Total: ৳1,300       │
├─────────────────────────────────────────────────────┤
│                              [Cancel] [Create Order]│
└─────────────────────────────────────────────────────┘
```

---

## 📝 Notes

### Hospitalization

- This is **display only** in OPD
- No order/status tracking for hospitalization
- IPD (Inpatient Department) is a **separate future module**
- When IPD is built, it will reference this prescription for admission context

### Backward Compatibility

- Existing prescriptions will have `prescriptionId = NULL`
- New prescriptions will get generated IDs
- Test orders without `prescriptionTestId` are standalone orders (legacy or direct orders)

### Analytics Enabled

With this structure, future analytics can answer:

- What % of recommended tests are actually ordered?
- Which tests are most commonly declined?
- Optional vs mandatory test ordering rate
- Average tests per prescription
- Revenue from test orders vs potential revenue

---

## 📅 Estimated Timeline

| Task                                       | Time           |
| ------------------------------------------ | -------------- |
| Schema migration                           | 30 min         |
| Prescription ID generation                 | 30 min         |
| Update prescription creation router        | 30 min         |
| Add hospitalization fields to form         | 30 min         |
| Create test order from prescription router | 1 hour         |
| Search prescription by ID endpoint         | 30 min         |
| Order Tests UI page                        | 2 hours        |
| Update prescription details modal          | 1 hour         |
| Testing & refinement                       | 1 hour         |
| **Total**                                  | **~7-8 hours** |

---

**Previous:** See `PLAN_1_COMPLETED.md` for completed features.  
**Next:** See `PLAN_3_FUTURE.md` for future enhancements (to be created).
