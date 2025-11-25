"use client";

import {
  AdvancedSelect,
  AdvancedSelectOption,
} from "@/components/ui/advanced-select";
import { formatDate } from "@/lib/date-format";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useState } from "react";
import { useDebounceCallback } from "usehooks-ts";

const safeClient = createSafeClient(client);

type PrescriptionForSelect = {
  id: string;
  prescriptionId: string | null;
  patientId: string;
  patientName: string;
  patientPhone: string | null;
  date: Date | string;
  pendingTestsCount: number;
};

interface PrescriptionAsyncSelectProps {
  value: string | null;
  onChange: (value: string | null) => void;
}

export function PrescriptionAsyncSelect({
  value,
  onChange,
}: PrescriptionAsyncSelectProps) {
  const [options, setOptions] = useState<AdvancedSelectOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Debounced search function
  const searchPrescriptions = useDebounceCallback(async (search: string) => {
    if (!search.trim()) {
      setOptions([]);
      return;
    }

    setIsLoading(true);

    const { data, error } = await safeClient.prescriptions.searchForSelect({
      search: search.trim(),
      limit: "100",
    });

    if (error) {
      console.error("Failed to search prescriptions:", error);
      setOptions([]);
    } else if (data) {
      const newOptions: AdvancedSelectOption[] = data.map(
        (p: PrescriptionForSelect) => ({
          value: p.id,
          label: `${p.prescriptionId || "No ID"} • ${p.patientName}`,
          customRender: (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1 text-sm">
              <span className="font-mono font-medium">
                {p.prescriptionId || "No ID"}
              </span>
              <span className="text-muted-foreground">•</span>
              <span>{p.patientName}</span>
              {p.patientPhone && (
                <>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-muted-foreground">
                    {p.patientPhone}
                  </span>
                </>
              )}
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">
                {formatDate(p.date)}
              </span>
            </div>
          ),
        }),
      );
      setOptions(newOptions);
    }

    setIsLoading(false);
  }, 300);

  // Handle input change for search
  const handleInputChange = (inputValue: string) => {
    searchPrescriptions(inputValue);
  };

  // Handle selection change
  const handleChange = (selectedValue: string) => {
    onChange(selectedValue || null);
  };

  return (
    <AdvancedSelect
      value={value || ""}
      onChange={handleChange}
      onInputChange={handleInputChange}
      options={options}
      placeholder="Type to search by Prescription ID, Patient Name, or Doctor..."
      isLoading={isLoading}
      isClearable
      filterOption={() => true} // Disable client-side filtering since we filter server-side
    />
  );
}
