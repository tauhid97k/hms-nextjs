# 📋 PLAN 4: Test Orders UX & Lab Workflow

**Last Updated:** November 30, 2025  
**Status:** 🚧 In Progress

---

## 🎯 Objective

Redesign the test orders module for better UX and implement the complete lab workflow:

1. **Phase 1 (Current):** Test Orders UX Improvements
2. **Phase 2 (Future):** Lab Processing & Results Entry
3. **Phase 3 (Future):** Report Generation & Delivery

---

## 📊 System Overview

### Entity Relationships

```
Prescription (Doctor recommends tests)
    │
    ├── prescription_tests (PENDING/ORDERED/DECLINED)
    │       │
    │       └── test_orders (one per ordered test)
    │               │
    │               ├── bill (payment tracking)
    │               │
    │               └── test_results (lab results)
    │
    └── test_reports (consolidated report when all complete)
```

### Status Systems (Separate Concerns)

| Entity                 | Statuses                                                                            | Owner           |
| ---------------------- | ----------------------------------------------------------------------------------- | --------------- |
| **prescription_tests** | PENDING, ORDERED, DECLINED                                                          | Order System    |
| **Bill**               | PENDING, PARTIAL, PAID, REFUNDED, CANCELLED                                         | Billing System  |
| **test_orders**        | ORDERED → IN_PROGRESS → IN_REVIEW → NEEDS_REVISION/COMPLETED → RELEASED → DELIVERED | Lab System      |
| **test_reports**       | READY, IN_REVIEW, RECEIVED, NOT_RECEIVED                                            | Delivery System |

---

## 🔄 Phase 1: Test Orders UX (Current Focus)

### 1.1 Table Redesign - Group by Prescription

**Current:** Grouped by Bill (one row per order session)  
**New:** Grouped by Prescription (consolidated view)

| Column          | Description                                                 |
| --------------- | ----------------------------------------------------------- |
| Prescription ID | PRS25-000001                                                |
| Patient         | Patient name                                                |
| Orders          | Count badge (e.g., "3 orders")                              |
| Last Order Date | Most recent order date                                      |
| Payment Status  | Overall status (PAID if all paid, else shows pending count) |
| Actions         | Dropdown menu                                               |

### 1.2 Actions Dropdown

| Action            | Description                                    |
| ----------------- | ---------------------------------------------- |
| **View Orders**   | Modal showing all orders with payment handling |
| **Update Status** | Change test status (IN_PROGRESS, etc.)         |
| **Create Report** | (Placeholder) Navigate to report creation      |
| **Test Reports**  | Modal showing test statuses                    |

### 1.3 View Orders Modal

Shows all orders under a prescription with consolidated payment:

```
┌─────────────────────────────────────────────────────────┐
│ Orders for PRS25-000001                                 │
│ Patient: John Doe (PID25-000001)                        │
├─────────────────────────────────────────────────────────┤
│ Summary: 3 orders | 2 Paid | 1 Pending                  │
│ Total: ৳5,000 | Paid: ৳3,500 | Due: ৳1,500              │
├─────────────────────────────────────────────────────────┤
│ Order #1 - BILL25-000001 (Nov 28, 2025)         [PAID]  │
│   • Blood Test - ৳500                          [Invoice]│
│   • Urine Test - ৳300                          [Invoice]│
├─────────────────────────────────────────────────────────┤
│ Order #2 - BILL25-000002 (Nov 29, 2025)      [PENDING]  │
│   • X-Ray Chest - ৳1,500                       [Invoice]│
├─────────────────────────────────────────────────────────┤
│ [Payment Method: ▼ Cash        ]  (if any unpaid)       │
├─────────────────────────────────────────────────────────┤
│ [Cancel]              [Confirm Payment]         [Print] │
└─────────────────────────────────────────────────────────┘
```

**Key Features:**

- Shows all bills under the prescription
- Consolidated payment summary
- Individual test items with mini invoice button
- **Must pay all unpaid bills at once** (single transaction)
- Print button generates consolidated invoice

### 1.4 Create Test Order Modal Enhancement

**Changes:**

- Show only unordered tests (PENDING/DECLINED)
- Header shows ordered count: "Select All" + "✓ 3/10 ordered"
- Cleaner focus on remaining tests

```
┌─────────────────────────────────────────────────────────┐
│ Create Test Order                                       │
├─────────────────────────────────────────────────────────┤
│ [Search prescription...]                                │
├─────────────────────────────────────────────────────────┤
│ Prescription: PRS25-000001                              │
│ Patient: John Doe | Doctor: Dr. Smith                   │
├─────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────────────┐ │
│ │ [✓] Select All                        ✓ 3/10 ordered│ │
│ ├─────────────────────────────────────────────────────┤ │
│ │ [ ] Blood Test                              ৳500    │ │
│ │ [ ] Urine Test                              ৳300    │ │
│ │ [ ] X-Ray Chest [Previously Skipped]       ৳1,500   │ │
│ └─────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│ Payment: [▼ Cash]  [ ] Mark as Paid                     │
├─────────────────────────────────────────────────────────┤
│ [Cancel]        [Create Order]    [Create Order & Print]│
└─────────────────────────────────────────────────────────┘
```

### 1.5 Test Reports Modal

Shows test statuses for ordered tests:

```
┌─────────────────────────────────────────────────────────┐
│ Test Reports - PRS25-000001                             │
├─────────────────────────────────────────────────────────┤
│ Overall Status: 2/5 Complete                            │
├─────────────────────────────────────────────────────────┤
│ • Blood Test                              [COMPLETE] ✓  │
│ • Urine Test                              [COMPLETE] ✓  │
│ • X-Ray Chest                           [IN_PROGRESS]   │
│ • CT Scan                                   [ORDERED]   │
│ • MRI Brain                                 [ORDERED]   │
├─────────────────────────────────────────────────────────┤
│ [Cancel]                          [See Report Details]  │
└─────────────────────────────────────────────────────────┘
```

**Note:** "See Report Details" is placeholder for Phase 3.

---

## 🔄 Phase 2: Lab Processing (Future)

### 2.1 Test Order Status Flow (✅ Implemented)

```
ORDERED (payment confirmed, waiting for lab)
    ↓ [Lab Tech: Start Processing]
IN_PROGRESS (lab technician working on test)
    ↓ [Lab Tech: Submit for Review]
IN_REVIEW (submitted to pathologist/lab head)
    ↓ [Pathologist Decision]
    ├── NEEDS_REVISION (rejected, waits for technician)
    │       ↓ [Lab Tech: Start Again]
    │   IN_PROGRESS (repeat cycle)
    │
    └── COMPLETED (approved by pathologist)
            ↓ [Report Room: Bundle & Release]
        RELEASED (ready for patient pickup)
            ↓ [Reception: Hand to Patient]
        DELIVERED (patient received report)
```

### 2.2 Schema Changes (✅ Implemented)

```prisma
enum TestStatus {
  ORDERED         // Test ordered, waiting for sample/processing
  IN_PROGRESS     // Lab technician working on it
  IN_REVIEW       // Report submitted for pathologist review
  NEEDS_REVISION  // Pathologist rejected, waiting for technician to revise
  COMPLETED       // Pathologist approved the results
  RELEASED        // Report room bundled, ready for pickup
  DELIVERED       // Patient received the report
  CANCELLED       // Test cancelled
}
```

### 2.3 Meta JSON Field (✅ Implemented)

Audit trail stored in `test_orders.meta`:

```typescript
meta: {
  submittedAt?: string,    // When submitted for review (IN_REVIEW)
  reviewedAt?: string,     // When pathologist reviewed
  reviewedBy?: string,     // Who reviewed (user ID)
  revisionCount?: number,  // How many times revised
  completedAt?: string,    // When approved (COMPLETED)
  releasedAt?: string,     // When released (RELEASED)
  deliveredAt?: string,    // When patient received (DELIVERED)
}
```

### 2.3 New Dashboard: Lab Reviews

Route: `/dashboard/lab-reviews`

Shows all tests in IN_REVIEW status for lab head to:

- Approve → COMPLETE
- Send for revision → REVISION (with comment)

### 2.4 Update Status Modal

Allows changing test status with optional comment:

```
┌─────────────────────────────────────────────────────────┐
│ Update Test Status                                      │
├─────────────────────────────────────────────────────────┤
│ Test: Blood Test (CBC)                                  │
│ Current Status: ORDERED                                 │
├─────────────────────────────────────────────────────────┤
│ New Status: [▼ IN_PROGRESS]                             │
│ Comment: [Optional note...]                             │
├─────────────────────────────────────────────────────────┤
│ [Cancel]                              [Update Status]   │
└─────────────────────────────────────────────────────────┘
```

---

## 🔄 Phase 3: Report Generation (Future)

### 3.1 Report Status Flow

```
[All tests COMPLETE]
    ↓ [Generate Report]
READY (report generated, waiting for pickup)
    ↓ [Patient disputes]
    ├── IN_REVIEW (re-checking results)
    │       ↓
    │   READY (after re-check)
    ↓
RECEIVED (patient collected - manual)
    or
NOT_RECEIVED (auto after 3 days)
```

### 3.2 New Table: test_reports

```prisma
model test_reports {
  id             String   @id @default(ulid())
  reportNumber   String   @unique  // RPT25-000001
  prescriptionId String
  status         ReportStatus @default(READY)
  generatedAt    DateTime @default(now())
  receivedAt     DateTime?
  receivedBy     String?  // Staff who handed over
  verifiedWith   String?  // Prescription ID for verification
  notes          String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  prescription   prescriptions @relation(...)
  testOrders     test_orders[] // All tests in this report
}

enum ReportStatus {
  READY         // Generated, waiting for pickup
  IN_REVIEW     // Patient disputed, re-checking
  RECEIVED      // Patient collected
  NOT_RECEIVED  // Auto after 3 days
}
```

### 3.3 Report Delivery Flow

1. Patient comes with prescription ID
2. Staff searches by prescription ID
3. System shows report status
4. If READY, staff clicks "Mark as Received"
5. Status changes to RECEIVED with timestamp

### 3.4 Auto NOT_RECEIVED

Cron job or scheduled task:

- Runs daily
- Finds reports with status READY and generatedAt > 3 days ago
- Updates status to NOT_RECEIVED

---

## 📝 Implementation Tasks

### Phase 1 Tasks (Current)

- [ ] Redesign test orders table (group by prescription)
- [ ] Create View Orders modal with consolidated payment
- [ ] Update Create Test Order modal (show ordered count)
- [ ] Create Test Reports modal (status view)
- [ ] Add Update Status action (placeholder for Phase 2)
- [ ] Implement consolidated payment (pay all unpaid at once)
- [ ] Add Print button (placeholder for print system)

### Phase 2 Tasks (✅ Implemented)

- [x] Update TestStatus enum in schema
- [x] Create Lab Reviews dashboard (`/dashboard/lab-reviews`)
- [x] Implement Update Status modal
- [x] Add status change history/audit (meta JSON field)
- [x] Lab technician result entry forms (Enter Results modal)
- [x] Test Results router with full CRUD + workflow actions
- [x] View Results modal
- [x] Review Result modal (approve/reject)

### Phase 3 Tasks (Future)

- [ ] Create test_reports table
- [ ] Implement report generation logic
- [ ] Create Reports dashboard
- [ ] Implement delivery workflow
- [ ] Add auto NOT_RECEIVED cron job
- [ ] Print consolidated report (multi-page PDF)

---

## 🔧 API Changes

### New Endpoints (Phase 1)

| Endpoint                              | Method | Description                             |
| ------------------------------------- | ------ | --------------------------------------- |
| `testOrders.getByPrescription`        | GET    | Get all orders grouped by prescription  |
| `testOrders.getOrdersForPrescription` | GET    | Get all bills/orders for a prescription |
| `payments.createBulk`                 | POST   | Pay multiple bills at once              |

### Updated Endpoints

| Endpoint                | Change                                         |
| ----------------------- | ---------------------------------------------- |
| `testOrders.getGrouped` | Return grouped by prescription instead of bill |

---

## 📚 Related Files

- `router/testOrders.ts` - Test order operations
- `router/bills.ts` - Billing operations
- `router/payments.ts` - Payment operations
- `app/dashboard/test-orders/` - Test orders page
- `docs/PLAN_2_TEST_ORDERS.md` - Original test orders plan

---

**Previous:** See `PLAN_2_TEST_ORDERS.md` for original implementation.  
**Next:** See `PLAN_3_FUTURE.md` for other future enhancements.
