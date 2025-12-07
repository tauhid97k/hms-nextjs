"use client";

import type { ComponentProps, RefObject } from "react";
import { LuPrinter } from "react-icons/lu";
import { useReactToPrint } from "react-to-print";
import { Button } from "./button";

interface PrintButtonProps
  extends Omit<ComponentProps<typeof Button>, "onClick"> {
  contentRef: RefObject<HTMLElement | null>;
  documentTitle?: string;
  onBeforePrint?: () => Promise<void>;
  onAfterPrint?: () => void;
}

export function PrintButton({
  contentRef,
  documentTitle,
  onBeforePrint,
  onAfterPrint,
  children,
  ...props
}: PrintButtonProps) {
  const handlePrint = useReactToPrint({
    contentRef,
    documentTitle,
    onBeforePrint,
    onAfterPrint,
  });

  return (
    <Button onClick={handlePrint} {...props}>
      <LuPrinter className="icon" />
      {children || "Print"}
    </Button>
  );
}
