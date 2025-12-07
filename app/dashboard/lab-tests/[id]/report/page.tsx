import type { TemplateContent } from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { notFound, redirect } from "next/navigation";
import { ReportPreview } from "./_components/report-preview";

type ReportPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReportPage({ params }: ReportPageProps) {
  const { id } = await params;

  // Fetch test order with result
  const testOrder = await client.testOrders.getOne(id);

  if (!testOrder) {
    notFound();
  }

  // Only allow report generation for completed tests
  if (
    testOrder.status !== "COMPLETED" &&
    testOrder.status !== "RELEASED" &&
    testOrder.status !== "DELIVERED"
  ) {
    redirect("/dashboard/lab-tests");
  }

  // Fetch the test result
  const result = await client.testResults.getByOrder(id);

  if (!result) {
    redirect("/dashboard/lab-tests");
  }

  return (
    <ReportPreview
      testOrder={testOrder}
      result={
        result as unknown as {
          id: string;
          templateId: string;
          resultData: unknown;
          status: string;
          template: { id: string; name: string; content: TemplateContent };
          initiatedByUser: { id: string; name: string };
          reviewedByUser: { id: string; name: string } | null;
          completedAt: string | Date | null;
          createdAt: string | Date;
        }
      }
    />
  );
}
