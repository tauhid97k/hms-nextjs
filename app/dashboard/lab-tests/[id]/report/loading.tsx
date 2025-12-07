import Spinner from "@/components/ui/spinner";

export default function ReportLoading() {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="text-center">
        <Spinner className="mx-auto size-8" />
        <p className="mt-4 text-sm text-muted-foreground">
          Generating report...
        </p>
      </div>
    </div>
  );
}
