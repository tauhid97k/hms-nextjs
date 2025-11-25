# 📋 Development Rules & Best Practices

**Last Updated:** November 25, 2025

---

## 🎯 Core Development Rules

These rules must be followed for all code changes to maintain consistency and quality.

---

### ✅ **Rule #1: Prescription Duplicate Prevention**

**Problem:** Multiple prescriptions can be created for the same appointment

**Rule:**

- ✅ One prescription per appointment
- ✅ Check for existing prescription before creating new one
- ✅ Show error if prescription already exists
- ✅ Provide "Edit Prescription" option instead

**Implementation:**

```typescript
// Before creating prescription
const existing = await prisma.prescriptions.findFirst({
  where: { appointmentId }
});

if (existing) {
  throw new Error("Prescription already exists for this appointment");
}
```

---

### ✅ **Rule #2: Router Pagination Pattern**

**Problem:** Inconsistent pagination patterns across routers

**Rule:**

- ✅ List endpoints return `PaginatedData<T>`
- ✅ Single resource endpoints return `T`
- ✅ Use consistent pagination parameters: `page`, `limit`
- ✅ Include metadata: `total`, `page`, `limit`

**Implementation:**

```typescript
// ✅ CORRECT: List endpoint
export const getPatients = os
  .handler(async ({ input }) => {
    const patients = await prisma.patients.findMany({
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    });

    const total = await prisma.patients.count();

    return {
      data: patients,
      meta: { page: input.page, limit: input.limit, total },
    };
  });

// ✅ CORRECT: Single resource endpoint
export const getPatient = os
  .handler(async ({ input }) => {
    const patient = await prisma.patients.findUnique({
      where: { id: input.id },
    });
    return patient; // Returns single object
  });
```

---

### ✅ **Rule #3: Input Validation**

**Problem:** Missing or inconsistent validation

**Rule:**

- ✅ Validate on frontend (react-hook-form + yup)
- ✅ Validate on backend (yup schemas)
- ✅ Add business logic validation
- ✅ Return clear error messages

**Implementation:**

```typescript
// ✅ Frontend validation
const schema = object({
  name: string().required("Name is required"),
  age: number().required("Age is required").positive().integer(),
});

const form = useForm({
  resolver: yupResolver(schema),
});

// ✅ Backend validation
export const createPatient = os
  .input(schema)
  .handler(async ({ input }) => {
    // Additional business logic validation
    if (input.age < 0 || input.age > 150) {
      throw new Error("Invalid age");
    }

    const patient = await prisma.patients.create({ data: input });
    return patient;
  });
```

---

### ✅ **Rule #4: Type Definitions Centralized**

**Problem:** Types scattered across components

**Rule:**

- ✅ All shared types in `lib/dataTypes.ts`
- ✅ Component-specific types in component file
- ✅ Import from centralized location
- ✅ Use Prisma-generated types when possible

**Implementation:**

```typescript
// ✅ CORRECT: lib/dataTypes.ts
export type Patient = {
  id: string;
  name: string;
  age: number;
  // ... other fields
};

export type PaginatedData<T> = {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
};

// ✅ CORRECT: Component imports
import type { Patient, PaginatedData } from "@/lib/dataTypes";

// ❌ WRONG: Inline type definitions
type Patient = { ... }; // Don't do this for shared types
```

---

### ✅ **Rule #5: Modal/Dialog Pattern**

**Problem:** Inconsistent modal rendering patterns

**Rule:**

- ✅ Always render modal component (don't conditionally mount)
- ✅ Control visibility with `open` prop
- ✅ Use `onOpenChange` callback
- ✅ Manage state externally
- ✅ Clean up state on close

**Implementation:**

```typescript
// ✅ CORRECT Pattern
export function MyModal({ open, onOpenChange }) {
  const [data, setData] = useState(null);

  const handleClose = () => {
    setData(null); // Clean up
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        {data ? <Content /> : <Loading />}
      </DialogContent>
    </Dialog>
  );
}

// ✅ Usage
const [modalOpen, setModalOpen] = useState(false);

return (
  <>
    <Button onClick={() => setModalOpen(true)}>Open</Button>
    <MyModal open={modalOpen} onOpenChange={setModalOpen} />
  </>
);

// ❌ WRONG: Conditional rendering
{modalOpen && <MyModal />} // Don't do this
```

---

### ✅ **Rule #6: Safe Client Usage**

**Problem:** Inconsistent error handling in client components

**Rule:**

- ✅ Use `createSafeClient(client)` in client components
- ✅ Use regular `client` in server components
- ✅ Handle errors consistently
- ✅ Use `safeClient` for ALL calls (queries + mutations)

**Implementation:**

```typescript
// ✅ CORRECT: Client component
"use client";

import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";

const safeClient = createSafeClient(client);

export function MyComponent() {
  const handleSubmit = async (data) => {
    // ✅ Use safeClient for queries
    const { data: user, error: userError } =
      await safeClient.users.getOne({ id: data.userId });

    if (userError) {
      toast.error(userError.message);
      return;
    }

    // ✅ Use safeClient for mutations
    const { error: createError } =
      await safeClient.patients.create(data);

    if (createError) {
      toast.error(createError.message);
    } else {
      toast.success("Created successfully!");
    }
  };
}

// ✅ CORRECT: Server component
export default async function Page() {
  // ✅ Use regular client
  const patients = await client.patients.getAll({ page: 1, limit: 20 });
  return <Table data={patients} />;
}
```

---

## 🎨 UI/UX Rules

These rules ensure consistent user interface patterns across the application.

---

### ✅ **Rule #7: Button Loading State**

**Problem:** Buttons don't show loading state during async operations

**Rule:**

- ✅ Use `isLoading` prop on Button component during async operations
- ✅ Disable button while loading
- ✅ Show spinner or loading text

**Implementation:**

```typescript
// ✅ CORRECT: Button with loading state
const [isLoading, setIsLoading] = useState(false);

const handleSubmit = async () => {
  setIsLoading(true);
  try {
    await safeClient.action();
  } finally {
    setIsLoading(false);
  }
};

<Button isLoading={isLoading} onClick={handleSubmit}>
  Submit
</Button>

// ❌ WRONG: No loading feedback
<Button onClick={handleSubmit}>Submit</Button>
```

---

### ✅ **Rule #8: Dropdown Menu Icons**

**Problem:** Dropdown menu items missing icons, inconsistent styling

**Rule:**

- ✅ Every dropdown menu item should have an icon
- ✅ Use Lucide icons consistently
- ✅ Icon size should be `h-4 w-4`
- ✅ Use `DropdownMenuLabel` for section headers

**Implementation:**

```typescript
// ✅ CORRECT: Dropdown with icons
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" size="icon">
      <MoreHorizontal className="h-4 w-4" />
    </Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuLabel>Actions</DropdownMenuLabel>
    <DropdownMenuSeparator />
    <DropdownMenuItem onClick={handleView}>
      <Eye className="mr-2 h-4 w-4" />
      View Details
    </DropdownMenuItem>
    <DropdownMenuItem onClick={handleEdit}>
      <Pencil className="mr-2 h-4 w-4" />
      Edit
    </DropdownMenuItem>
    <DropdownMenuItem onClick={handleDelete} className="text-destructive">
      <Trash2 className="mr-2 h-4 w-4" />
      Delete
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>

// ❌ WRONG: No icons, no label
<DropdownMenuItem>View</DropdownMenuItem>
<DropdownMenuItem>Edit</DropdownMenuItem>
```

---

### ✅ **Rule #9: Form Field Labels**

**Problem:** Inconsistent form field labeling

**Rule:**

- ✅ Use `FieldLabel` component for all form labels
- ✅ Mark required fields with asterisk
- ✅ Use consistent spacing

**Implementation:**

```typescript
// ✅ CORRECT: Using FieldLabel
<FieldLabel required>Patient Name</FieldLabel>
<Input {...register("name")} />

// ❌ WRONG: Plain label or no label
<label>Patient Name</label>
<Input {...register("name")} />
```

---

### ✅ **Rule #10: Checkbox with Conditional Fields**

**Problem:** Conditional fields not properly shown/hidden

**Rule:**

- ✅ Use controlled checkbox with `watch()` from react-hook-form
- ✅ Conditionally render dependent fields
- ✅ Clear dependent field values when checkbox is unchecked

**Implementation:**

```typescript
// ✅ CORRECT: Checkbox with conditional textarea
const needsHospitalization = watch("needsHospitalization");

<div className="flex items-center space-x-2">
  <Checkbox
    id="needsHospitalization"
    checked={needsHospitalization}
    onCheckedChange={(checked) => {
      setValue("needsHospitalization", !!checked);
      if (!checked) {
        setValue("hospitalizationNotes", ""); // Clear when unchecked
      }
    }}
  />
  <label htmlFor="needsHospitalization">Needs Hospitalization</label>
</div>

{needsHospitalization && (
  <div>
    <FieldLabel>Hospitalization Notes</FieldLabel>
    <Textarea {...register("hospitalizationNotes")} />
  </div>
)}
```

---

### ✅ **Rule #11: Status Badges**

**Problem:** Inconsistent status display across the app

**Rule:**

- ✅ Use Badge component for status display
- ✅ Use consistent color coding:
  - `default` (gray) - PENDING, WAITING
  - `success` (green) - COMPLETED, PAID, ORDERED
  - `warning` (yellow) - PARTIAL, IN_PROGRESS
  - `destructive` (red) - CANCELLED, DECLINED

**Implementation:**

```typescript
// ✅ CORRECT: Status badge with consistent colors
const getStatusVariant = (status: string) => {
  switch (status) {
    case "COMPLETED":
    case "PAID":
    case "ORDERED":
      return "success";
    case "PARTIAL":
    case "IN_PROGRESS":
    case "IN_CONSULTATION":
      return "warning";
    case "CANCELLED":
    case "DECLINED":
      return "destructive";
    default:
      return "default";
  }
};

<Badge variant={getStatusVariant(status)}>{status}</Badge>
```

---

### ✅ **Rule #12: Event Handler Typing**

**Problem:** Using `as any` for event handlers

**Rule:**

- ✅ Use proper event types from React
- ✅ Use union types when handler accepts multiple event types
- ✅ Never use `as any` for events

**Implementation:**

```typescript
// ✅ CORRECT: Proper event typing
const handleRemove = (
  e: React.MouseEvent | React.KeyboardEvent
) => {
  e.preventDefault();
  e.stopPropagation();
  // ... logic
};

// For onClick
<button onClick={(e) => handleRemove(e)}>Remove</button>

// For onKeyDown (accessibility)
<span
  role="button"
  tabIndex={0}
  onClick={(e) => handleRemove(e)}
  onKeyDown={(e) => {
    if (e.key === "Enter" || e.key === " ") {
      handleRemove(e);
    }
  }}
>
  Remove
</span>

// ❌ WRONG: Using 'as any'
onKeyDown={(e) => handleRemove(e as any)}
```

---

### ✅ **Rule #13: Dialog/Modal Content Styling**

**Problem:** Adding unnecessary overflow classes to DialogContent

**Rule:**

- ✅ Never add `overflow-y-auto` or `max-h-*` to `DialogContent`
- ✅ The modal component already handles responsiveness and scrolling
- ✅ Only use `max-w-*` to control width if needed

**Implementation:**

```typescript
// ✅ CORRECT: Let modal handle overflow
<Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent className="max-w-3xl">
    <DialogHeader>
      <DialogTitle>Title</DialogTitle>
    </DialogHeader>
    {/* Content */}
  </DialogContent>
</Dialog>

// ❌ WRONG: Adding overflow classes
<DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
  {/* Don't do this - modal already handles scrolling */}
</DialogContent>
```

---

### ✅ **Rule #14: Form FieldSet Pattern**

**Problem:** Form fields not properly disabled during submission

**Rule:**

- ✅ Wrap all form fields inside `<FieldSet>` component from `@/components/ui/field`
- ✅ Use `disabled={isSubmitting}` on FieldSet to disable all fields during submission
- ✅ Get `isSubmitting` from `useForm()` formState
- ✅ This automatically disables all inputs, selects, buttons inside
- ✅ `FieldSet` already has `gap-6` built-in, no need for `space-y-*` classes

**Implementation:**

```typescript
// ✅ CORRECT: Form with FieldSet component
import { FieldSet, FieldLabel } from "@/components/ui/field";

const {
  register,
  handleSubmit,
  formState: { isSubmitting, errors },
} = useForm();

<form onSubmit={handleSubmit(onSubmit)}>
  <FieldSet disabled={isSubmitting}>
    <div>
      <FieldLabel required>Name</FieldLabel>
      <Input {...register("name")} />
    </div>

    <div>
      <FieldLabel required>Email</FieldLabel>
      <Input {...register("email")} />
    </div>

    <Button type="submit" isLoading={isSubmitting}>
      Submit
    </Button>
  </FieldSet>
</form>

// ❌ WRONG: Using raw fieldset or no fieldset
<form onSubmit={handleSubmit(onSubmit)}>
  <fieldset className="space-y-4">  {/* Don't use raw fieldset */}
    ...
  </fieldset>
</form>

// ❌ WRONG: Manual disabling on each field
<form onSubmit={handleSubmit(onSubmit)}>
  <Input disabled={isSubmitting} {...register("name")} />
  <Input disabled={isSubmitting} {...register("email")} />
  <Button disabled={isSubmitting}>Submit</Button>
</form>
```

**Benefits:**

- Single point of control for disabling
- Prevents accidental form edits during submission
- Cleaner code (no need to add `disabled` to each field)
- Consistent spacing with built-in `gap-6`
- Native HTML behavior, works with all form elements

---

## 🎯 Additional Best Practices

### **Audit Trail Pattern**

**Rule:** Use single `initiatedBy` field for audit tracking

```prisma
model example_table {
  id          String   @id @default(ulid())
  initiatedBy String   // Who created/updated this record
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  initiatedByUser users @relation("InitiatedExamples", fields: [initiatedBy], references: [id])
}
```

**Special Cases:**

- `payments`: Keep `initiatedBy` (who created record)
- `test_results`: Use `initiatedBy` + `reviewedBy` (different people)

---

### **Context Middleware Pattern**

**Rule:** Use context middleware for session handling

```typescript
// router/context.ts
export const protectedOS = authedOS.use(async ({ context, next }) => {
  if (!context.user?.id) {
    throw new Error("Unauthorized");
  }
  return next({ context: { user: context.user } });
});

// Usage in routers
export const createPatient = protectedOS
  .handler(async ({ input, context }) => {
    const patient = await prisma.patients.create({
      data: {
        ...input,
        initiatedBy: context.user.id, // ✅ From context
      },
    });
    return patient;
  });
```

---

### **Error Handling Pattern**

**Rule:** Consistent error handling across the app

```typescript
// ✅ Frontend
try {
  const { error } = await safeClient.action();
  if (error) {
    toast.error(error.message || "Operation failed");
  } else {
    toast.success("Success!");
  }
} catch (error) {
  console.error("Unexpected error:", error);
  toast.error("An unexpected error occurred");
}

// ✅ Backend
export const action = protectedOS
  .handler(async ({ input }) => {
    // Validation errors
    if (!input.required) {
      throw new Error("Required field missing");
    }

    // Business logic errors
    const existing = await prisma.model.findFirst({ where: {...} });
    if (existing) {
      throw new Error("Already exists");
    }

    // Database operations
    const result = await prisma.model.create({ data: input });
    return result;
  });
```

---

## 📊 Compliance Checklist

Before submitting code, verify:

### Backend

- [ ] Types centralized in `lib/dataTypes.ts`
- [ ] Validation on frontend and backend
- [ ] Pagination pattern consistent
- [ ] Error handling consistent
- [ ] Audit trail uses `initiatedBy`
- [ ] Context middleware for protected routes
- [ ] No TypeScript errors

### Frontend

- [ ] Using `safeClient` in client components
- [ ] Modal pattern follows rules (always render, no overflow classes)
- [ ] Button loading states implemented
- [ ] Dropdown menus have icons
- [ ] Form labels use `FieldLabel` component
- [ ] Forms use `FieldSet` with `disabled={isSubmitting}`
- [ ] Status badges use consistent colors
- [ ] No `as any` casts in event handlers

---

## 🚀 Quick Reference

### API Patterns

| Scenario         | Pattern            | Example                        |
| ---------------- | ------------------ | ------------------------------ |
| List endpoint    | `PaginatedData<T>` | `getPatients()`                |
| Single resource  | `T`                | `getPatient(id)`               |
| Client component | `safeClient`       | `safeClient.patients.create()` |
| Server component | `client`           | `client.patients.getAll()`     |

### UI Patterns

| Scenario       | Pattern           | Example                                  |
| -------------- | ----------------- | ---------------------------------------- |
| Modal          | Always render     | `<Dialog open={open}>`                   |
| Button loading | `isLoading` prop  | `<Button isLoading={loading}>`           |
| Dropdown icons | Lucide `h-4 w-4`  | `<Eye className="mr-2 h-4 w-4" />`       |
| Form labels    | `FieldLabel`      | `<FieldLabel required>Name</FieldLabel>` |
| Form FieldSet  | `FieldSet`        | `<FieldSet disabled={isSubmitting}>`     |
| Status display | `Badge` component | `<Badge variant="success">`              |

### Data Patterns

| Scenario      | Pattern            | Example                        |
| ------------- | ------------------ | ------------------------------ |
| Validation    | Frontend + Backend | `yup` schemas                  |
| Audit         | `initiatedBy`      | From `context.user.id`         |
| Types         | Centralized        | `lib/dataTypes.ts`             |
| ID Generation | Database locking   | `PID25-000001`, `PRS25-000001` |

---

**Remember:** These rules exist to maintain consistency, quality, and maintainability. Follow them strictly! 🎯
