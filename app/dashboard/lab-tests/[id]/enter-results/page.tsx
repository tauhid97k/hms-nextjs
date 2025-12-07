import type { TemplateContent } from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { notFound, redirect } from "next/navigation";
import { EnterResultsForm } from "./_components/enter-results-form";

type Template = {
  id: string;
  name: string;
  content: TemplateContent;
  isDefault: boolean;
};

type ExistingResult = {
  id: string;
  templateId: string;
  resultData: unknown;
  status: string;
};

type EnterResultsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EnterResultsPage({
  params,
}: EnterResultsPageProps) {
  const { id } = await params;

  // Fetch test order with related data
  const testOrder = await client.testOrders.getOne(id);

  if (!testOrder) {
    notFound();
  }

  // Check if test order is in correct status
  if (testOrder.status !== "IN_PROGRESS" && testOrder.status !== "NEEDS_REVISION") {
    redirect("/dashboard/lab-tests");
  }

  // Fetch active templates for this test type
  const templates = await client.testTemplates.getActive(testOrder.testType.id);

  // Fetch existing result if editing (NEEDS_REVISION status)
  let existingResult = null;
  if (testOrder.status === "NEEDS_REVISION") {
    existingResult = await client.testResults.getByOrder(id);
  }

  return (
    <EnterResultsForm
      testOrder={testOrder}
      templates={templates as Template[]}
      existingResult={existingResult as ExistingResult | null}
    />
  );
}
