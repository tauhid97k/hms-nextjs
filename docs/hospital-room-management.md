# Hospital Room Management System

## Overview

A comprehensive room management system for hospitals that tracks room types, room assignments, patient admissions/discharges, and integrates with the existing billing system.

---

## Database Schema

### 1. RoomType

Defines categories of rooms (ICU, General Ward, Doctor Office, MRI Room, etc.)

| Field       | Type     | Description                                  |
| ----------- | -------- | -------------------------------------------- |
| id          | UUID     | Primary key                                  |
| name        | String   | Room type name (e.g., "ICU", "Private Ward") |
| description | String?  | Optional description                         |
| icon        | String?  | Icon identifier for UI                       |
| color       | String?  | Color code for UI badges                     |
| dailyRate   | Decimal  | Base daily rate for billing                  |
| isActive    | Boolean  | Soft delete flag                             |
| createdAt   | DateTime | Created timestamp                            |
| updatedAt   | DateTime | Updated timestamp                            |

### 2. Room

Physical rooms in the hospital.

| Field        | Type     | Description                               |
| ------------ | -------- | ----------------------------------------- |
| id           | UUID     | Primary key                               |
| roomNumber   | String   | Custom room number (e.g., "101", "A-201") |
| floor        | String?  | Floor identifier                          |
| roomTypeId   | UUID     | FK to RoomType                            |
| departmentId | UUID?    | FK to Department (optional)               |
| capacity     | Int      | Maximum occupants                         |
| status       | Enum     | AVAILABLE, OCCUPIED, MAINTENANCE, CLOSED  |
| notes        | String?  | Additional notes                          |
| isActive     | Boolean  | Soft delete flag                          |
| createdAt    | DateTime | Created timestamp                         |
| updatedAt    | DateTime | Updated timestamp                         |

### 3. RoomUser

Junction table linking users to rooms (staff assignments).

| Field        | Type      | Description                     |
| ------------ | --------- | ------------------------------- |
| id           | UUID      | Primary key                     |
| roomId       | UUID      | FK to Room                      |
| userId       | UUID      | FK to User                      |
| assignedAt   | DateTime  | When assigned                   |
| unassignedAt | DateTime? | When unassigned (null = active) |
| isPrimary    | Boolean   | Primary person for this room    |
| notes        | String?   | Assignment notes                |
| isActive     | Boolean   | Soft delete flag                |
| createdAt    | DateTime  | Created timestamp               |
| updatedAt    | DateTime  | Updated timestamp               |

### 4. PatientAdmission

Tracks patient admissions and discharges.

| Field                 | Type      | Description                                 |
| --------------------- | --------- | ------------------------------------------- |
| id                    | UUID      | Primary key                                 |
| admissionNumber       | String    | Auto-generated (ADM-YYYYMMDD-XXX)           |
| patientId             | UUID      | FK to User (patient)                        |
| roomId                | UUID      | FK to Room                                  |
| admittedById          | UUID      | FK to User (staff who admitted)             |
| admissionDate         | DateTime  | Admission date/time                         |
| expectedDischargeDate | DateTime? | Expected discharge                          |
| dischargeDate         | DateTime? | Actual discharge date                       |
| dischargedById        | UUID?     | FK to User (staff who discharged)           |
| status                | Enum      | ADMITTED, DISCHARGED, TRANSFERRED, DECEASED |
| admissionReason       | String    | Reason for admission                        |
| diagnosis             | String?   | Diagnosis details                           |
| dischargeNotes        | String?   | Notes at discharge                          |
| dischargeSummary      | String?   | Medical summary                             |
| dailyRate             | Decimal   | Rate at time of admission                   |
| isActive              | Boolean   | Soft delete flag                            |
| createdAt             | DateTime  | Created timestamp                           |
| updatedAt             | DateTime  | Updated timestamp                           |

---

## Billing Integration

Patient admissions integrate with the existing billing system (same as appointments and test orders).

### Bill Creation

- When a patient is **admitted**, a bill is created with `billableType: "ADMISSION"`
- `billableId` references the `PatientAdmission.id`
- Daily room charges are added as bill items

### Bill Items for Admission

```
BillItem:
- Room charges (dailyRate × days)
- Additional services
- Medications administered
- Procedures performed
```

### Payment Flow

- Same payment system used for appointments/test orders
- Supports partial payments
- Payment methods from existing PaymentMethod table

---

## Room Occupancy Display

### Aggregation Logic

Rooms display occupancy grouped by user role:

```
Room 101 (ICU) - 2 Patients, 1 Nurse
Room 201 (Doctor Office) - 1 Doctor, 2 Nurses
Room 301 (MRI Room) - 3 Lab Technicians
Room 401 (General Ward) - 18/20 Patients
```

### Query Strategy

```sql
SELECT
  r.id,
  r.roomNumber,
  rt.name as roomType,
  u.role,
  COUNT(ru.id) as count
FROM rooms r
JOIN room_types rt ON r.roomTypeId = rt.id
LEFT JOIN room_users ru ON r.id = ru.roomId AND ru.isActive = true
LEFT JOIN users u ON ru.userId = u.id
GROUP BY r.id, u.role
```

For patient admissions (separate from staff):

```sql
SELECT
  r.id,
  COUNT(pa.id) as patientCount
FROM rooms r
LEFT JOIN patient_admissions pa ON r.id = pa.roomId
  AND pa.status = 'ADMITTED'
GROUP BY r.id
```

---

## Features

### Room Types Management

- [x] Create room type with name, description, daily rate
- [x] Edit room type
- [x] Delete room type (soft delete)
- [x] List room types with pagination/search

### Rooms Management

- [x] Create room with number, floor, type, department, capacity
- [x] Edit room details
- [x] Change room status (Available/Maintenance/Closed)
- [x] Delete room (soft delete)
- [x] List rooms with filters (type, department, status, floor)
- [x] View room occupancy (staff + patients)

### Staff Room Assignment

- [x] Assign staff (doctors, nurses, technicians) to rooms
- [x] Unassign staff from rooms
- [x] View staff assigned to each room
- [x] Mark primary staff for room

### Patient Admission

- [x] Admit patient to available room
- [x] Auto-generate admission number
- [x] Set expected discharge date
- [x] Create bill on admission
- [x] View admission history

### Patient Discharge

- [x] Discharge patient from room
- [x] Add discharge notes/summary
- [x] Finalize billing
- [x] Update room availability
- [x] Print discharge summary

### Billing

- [x] Auto-create bill on admission
- [x] Add daily room charges
- [x] Add additional services/items
- [x] Process payments (full/partial)
- [x] Print invoice (reuse existing InvoicePrint component)

---

## UI Pages

### Sidebar Structure

```
Hospital (collapsible)
├── Admissions (/dashboard/hospital/admissions)
│   └── List of current admissions with admit/discharge actions
├── Rooms (/dashboard/hospital/rooms)
│   └── Room management with occupancy view
└── Room Types (/dashboard/hospital/room-types)
    └── Room type CRUD
```

### Page Components

#### 1. Room Types Page (`/dashboard/hospital/room-types`)

- DataTable with room types
- Create/Edit modal
- Columns: Name, Description, Daily Rate, Status, Actions

#### 2. Rooms Page (`/dashboard/hospital/rooms`)

- DataTable with rooms
- Filters: Type, Department, Status, Floor
- Columns: Room #, Type, Floor, Dept, Capacity, Occupancy, Status, Actions
- Occupancy shows aggregated roles (e.g., "1 Doctor, 2 Nurses" or "3/5 Patients")
- Click to view room details with full occupant list

#### 3. Admissions Page (`/dashboard/hospital/admissions`)

- Tabs: Current Admissions | Discharge History
- Current: List of admitted patients with room, duration, actions
- Actions: View Details, Discharge, Add Charges, Print
- Discharge History: Past admissions with filters

#### 4. Room Detail Modal/Page

- Room info (number, type, floor, department)
- Staff assigned (with assign/unassign)
- Patients admitted (with admit/discharge)
- Occupancy visualization

#### 5. Admission Form Modal

- Select patient (search existing or create new)
- Select available room (filtered by type)
- Admission date, expected discharge
- Admission reason, initial diagnosis
- Daily rate (auto-filled from room type)

#### 6. Discharge Form Modal

- Discharge date
- Discharge notes
- Discharge summary
- Final bill review
- Print options

---

## API Routes

### Room Types

```
GET    /room-types          - List all room types
GET    /room-types/:id      - Get room type by ID
POST   /room-types          - Create room type
PUT    /room-types/:id      - Update room type
DELETE /room-types/:id      - Soft delete room type
```

### Rooms

```
GET    /rooms               - List rooms (with filters)
GET    /rooms/:id           - Get room with occupancy
POST   /rooms               - Create room
PUT    /rooms/:id           - Update room
DELETE /rooms/:id           - Soft delete room
PUT    /rooms/:id/status    - Update room status
```

### Room Users (Staff Assignment)

```
GET    /rooms/:id/users     - Get users assigned to room
POST   /rooms/:id/users     - Assign user to room
DELETE /rooms/:id/users/:userId - Unassign user from room
```

### Admissions

```
GET    /admissions          - List admissions (with filters)
GET    /admissions/:id      - Get admission details
POST   /admissions          - Create admission (admit patient)
PUT    /admissions/:id      - Update admission
POST   /admissions/:id/discharge - Discharge patient
GET    /admissions/room/:roomId - Get admissions for room
```

---

## Role Permissions Required

This module requires role-based access control:

| Action                | Roles Allowed                      |
| --------------------- | ---------------------------------- |
| View rooms            | All authenticated                  |
| Manage room types     | ADMIN                              |
| Manage rooms          | ADMIN, RECEPTIONIST                |
| Assign staff to rooms | ADMIN                              |
| Admit patients        | ADMIN, RECEPTIONIST, DOCTOR, NURSE |
| Discharge patients    | ADMIN, DOCTOR, NURSE               |
| View admissions       | All authenticated                  |
| Manage billing        | ADMIN, RECEPTIONIST                |

**Note:** Role permissions system must be implemented first.

---

## Implementation Order

### Phase 1: Role Permissions (Prerequisite)

1. Role permissions schema
2. Permission checking middleware
3. UI permission guards

### Phase 2: Room Foundation

1. Database migrations (RoomType, Room, RoomUser)
2. Room Types CRUD (router + UI)
3. Rooms CRUD (router + UI)
4. Staff assignment to rooms

### Phase 3: Patient Admissions

1. Database migration (PatientAdmission)
2. Admission router
3. Admission UI (list, form, details)
4. Discharge flow

### Phase 4: Billing Integration

1. Connect to existing Bill system
2. Auto-create bills on admission
3. Daily charge calculation
4. Payment processing
5. Invoice printing (reuse InvoicePrint)

### Phase 5: Dashboard & Reports

1. Room availability dashboard
2. Occupancy statistics
3. Admission reports
4. Revenue reports

---

## File Structure

```
app/dashboard/hospital/
├── page.tsx                    # Redirect to admissions
├── admissions/
│   ├── page.tsx               # Admissions list
│   └── _components/
│       ├── admissions-table.tsx
│       ├── admission-form-modal.tsx
│       ├── discharge-form-modal.tsx
│       └── admission-details-modal.tsx
├── rooms/
│   ├── page.tsx               # Rooms list
│   └── _components/
│       ├── rooms-table.tsx
│       ├── room-form-modal.tsx
│       ├── room-details-modal.tsx
│       └── assign-user-modal.tsx
└── room-types/
    ├── page.tsx               # Room types list
    └── _components/
        ├── room-types-table.tsx
        └── room-type-form-modal.tsx

router/
├── roomTypes.ts
├── rooms.ts
└── admissions.ts

prisma/schema.prisma           # Add new models
```

---

## Notes

- Reuses existing billing system (Bill, BillItem, Payment)
- Reuses existing InvoicePrint component for invoices
- Staff assignments use existing User table with roles
- Department attachment is optional for flexibility
- Room numbers are custom strings for flexibility (101, A-201, ICU-1, etc.)
