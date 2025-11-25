import { CreateTestOrderForm } from "./_components/create-test-order-form";

export default function CreateTestOrderPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium">Create Test Order</h1>
        <p className="text-sm text-muted-foreground">
          Search for a prescription and create test orders. A bill will be
          automatically generated.
        </p>
      </div>

      <CreateTestOrderForm />
    </div>
  );
}
