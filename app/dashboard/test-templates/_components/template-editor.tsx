"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type {
  TableSection,
  TemplateContent,
  TemplateRow,
  TextSection,
} from "@/lib/dataTypes";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuArrowLeft, LuTable, LuText, LuTrash, LuX } from "react-icons/lu";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

// Generate unique IDs
const generateId = () => Math.random().toString(36).substring(2, 9);

interface TemplateEditorProps {
  template: {
    id: string;
    testTypeId: string;
    name: string;
    content: unknown; // Prisma returns JsonValue, we cast it
    isDefault: boolean;
    isActive: boolean;
    testType?: {
      id: string;
      name: string;
      code: string;
    };
  };
}

export const TemplateEditor = ({ template }: TemplateEditorProps) => {
  const router = useRouter();
  const [name, setName] = useState(template.name);
  // Cast content to TemplateContent
  const templateContent = template.content as TemplateContent | null;
  const [sections, setSections] = useState<TemplateContent["sections"]>(
    templateContent?.sections || [],
  );
  const [isSaving, setIsSaving] = useState(false);
  const [addSectionOpen, setAddSectionOpen] = useState(false);

  // Save template
  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Template name is required");
      return;
    }

    setIsSaving(true);
    const { error } = await safeClient.testTemplates.update({
      id: template.id,
      data: {
        name,
        content: { sections },
      },
    });

    if (error) {
      toast.error(error.message || "Failed to save template");
      setIsSaving(false);
      return;
    }

    toast.success("Template saved successfully");
    setIsSaving(false);
    router.refresh();
  };

  // Add table section
  const addTableSection = (title: string, rowCount: number) => {
    const newSection: TableSection = {
      type: "table",
      id: generateId(),
      title,
      columns: [
        {
          id: generateId(),
          key: "parameter",
          label: "Parameter",
          width: "35%",
          editable: false,
        },
        {
          id: generateId(),
          key: "result",
          label: "Result",
          width: "20%",
          editable: true,
        },
        {
          id: generateId(),
          key: "unit",
          label: "Unit",
          width: "15%",
          editable: false,
        },
        {
          id: generateId(),
          key: "range",
          label: "Normal Range",
          width: "30%",
          editable: false,
        },
      ],
      rows: Array.from({ length: rowCount }, (_, i) => ({
        id: generateId(),
        cells: { parameter: `Parameter ${i + 1}`, unit: "", range: "" },
      })),
    };
    setSections([...sections, newSection]);
    setAddSectionOpen(false);
  };

  // Add text section
  const addTextSection = (label: string) => {
    const newSection: TextSection = {
      type: "text",
      id: generateId(),
      label,
      placeholder: `Enter ${label.toLowerCase()}...`,
      rows: 3,
    };
    setSections([...sections, newSection]);
    setAddSectionOpen(false);
  };

  // Remove section
  const removeSection = (sectionId: string) => {
    setSections(sections.filter((s) => s.id !== sectionId));
  };

  // Update table section title
  const updateTableTitle = (sectionId: string, title: string) => {
    setSections(
      sections.map((s) =>
        s.id === sectionId && s.type === "table" ? { ...s, title } : s,
      ),
    );
  };

  // Update text section label
  const updateTextLabel = (sectionId: string, label: string) => {
    setSections(
      sections.map((s) =>
        s.id === sectionId && s.type === "text" ? { ...s, label } : s,
      ),
    );
  };

  // Add row to table
  const addRow = (sectionId: string) => {
    setSections(
      sections.map((s) => {
        if (s.id === sectionId && s.type === "table") {
          const newRow: TemplateRow = {
            id: generateId(),
            cells: { parameter: "", unit: "", range: "" },
          };
          return { ...s, rows: [...s.rows, newRow] };
        }
        return s;
      }),
    );
  };

  // Remove row from table
  const removeRow = (sectionId: string, rowId: string) => {
    setSections(
      sections.map((s) => {
        if (s.id === sectionId && s.type === "table") {
          return { ...s, rows: s.rows.filter((r) => r.id !== rowId) };
        }
        return s;
      }),
    );
  };

  // Update row cell
  const updateRowCell = (
    sectionId: string,
    rowId: string,
    key: string,
    value: string,
  ) => {
    setSections(
      sections.map((s) => {
        if (s.id === sectionId && s.type === "table") {
          return {
            ...s,
            rows: s.rows.map((r) =>
              r.id === rowId
                ? { ...r, cells: { ...r.cells, [key]: value } }
                : r,
            ),
          };
        }
        return s;
      }),
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex gap-4">
          <Button
            variant="secondary"
            size="icon"
            onClick={() => router.push("/dashboard/test-templates")}
          >
            <LuArrowLeft />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Edit Template</h1>
            <p className="mb-1 text-muted-foreground">
              {template.testType?.name} ({template.testType?.code})
            </p>
            {template.isDefault && (
              <Badge variant="default">Default Template</Badge>
            )}
          </div>
        </div>
        <Button isLoading={isSaving} onClick={handleSave}>
          Save Template
        </Button>
      </div>

      {/* Template Name */}
      <Card>
        <CardHeader>
          <CardTitle>Template Details</CardTitle>
        </CardHeader>
        <CardContent>
          <Field>
            <FieldLabel>Template Name</FieldLabel>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., CBC Standard"
            />
          </Field>
        </CardContent>
      </Card>

      {/* Header Preview */}
      <Card className="border-dashed bg-muted/20">
        <CardHeader className="pb-3">
          <CardDescription className="text-xs font-medium tracking-wide uppercase">
            Report Header (Auto-generated)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border bg-background p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-lg font-semibold">
                  {"{{hospital_name}}"}
                </div>
                <div className="text-sm text-muted-foreground">
                  {"{{hospital_address}}"}
                </div>
              </div>
              <div className="text-right text-sm">
                <div>Date: {"{{date}}"}</div>
                <div>Report ID: {"{{report_id}}"}</div>
              </div>
            </div>
            <div className="mt-4 flex gap-8 border-t pt-3 text-sm">
              <div>
                <span className="text-muted-foreground">Patient:</span>{" "}
                <span className="font-medium">{"{{patient_name}}"}</span>
              </div>
              <div>
                <span className="text-muted-foreground">ID:</span>{" "}
                <span className="font-medium">{"{{patient_id}}"}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Age/Sex:</span>{" "}
                <span className="font-medium">{"{{age}}/{{sex}}"}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Sections */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Template Content</CardTitle>
              <CardDescription>
                Add tables and text fields to build your report template
              </CardDescription>
            </div>
            <Popover open={addSectionOpen} onOpenChange={setAddSectionOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline">Add Section</Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" align="end">
                <AddSectionForm
                  onAddTable={addTableSection}
                  onAddText={addTextSection}
                  onClose={() => setAddSectionOpen(false)}
                />
              </PopoverContent>
            </Popover>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {sections.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed py-12 text-center text-muted-foreground">
              <p>No sections added yet.</p>
              <p className="text-sm">
                Click &quot;Add Section&quot; to start building your template.
              </p>
            </div>
          ) : (
            sections.map((section) => (
              <div key={section.id} className="rounded-lg border">
                {section.type === "table" ? (
                  <TableSectionEditor
                    section={section}
                    onUpdateTitle={(title) =>
                      updateTableTitle(section.id, title)
                    }
                    onAddRow={() => addRow(section.id)}
                    onRemoveRow={(rowId) => removeRow(section.id, rowId)}
                    onUpdateCell={(rowId, key, value) =>
                      updateRowCell(section.id, rowId, key, value)
                    }
                    onRemove={() => removeSection(section.id)}
                  />
                ) : (
                  <TextSectionEditor
                    section={section}
                    onUpdateLabel={(label) =>
                      updateTextLabel(section.id, label)
                    }
                    onRemove={() => removeSection(section.id)}
                  />
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Footer Preview */}
      <Card className="border-dashed bg-muted/20">
        <CardHeader className="pb-3">
          <CardDescription className="text-xs font-medium tracking-wide uppercase">
            Report Footer (Auto-generated)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border bg-background p-4">
            <div className="flex items-end justify-between">
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-muted-foreground">Verified by:</span>{" "}
                  <span className="font-medium">{"{{pathologist_name}}"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Designation:</span>{" "}
                  <span className="font-medium">
                    {"{{pathologist_designation}}"}
                  </span>
                </div>
              </div>
              <div className="text-center">
                <div className="mb-1 h-12 w-32 border-b-2 border-dashed"></div>
                <div className="text-xs text-muted-foreground">Signature</div>
              </div>
            </div>
            <div className="mt-4 border-t pt-3 text-center text-xs text-muted-foreground">
              This is a computer-generated report. For queries, contact:{" "}
              {"{{hospital_phone}}"}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Add Section Form
const AddSectionForm = ({
  onAddTable,
  onAddText,
  onClose,
}: {
  onAddTable: (title: string, rowCount: number) => void;
  onAddText: (label: string) => void;
  onClose: () => void;
}) => {
  const [mode, setMode] = useState<"select" | "table" | "text">("select");
  const [tableTitle, setTableTitle] = useState("");
  const [rowCount, setRowCount] = useState(3);
  const [textLabel, setTextLabel] = useState("");

  if (mode === "select") {
    return (
      <div className="space-y-2">
        <h4 className="font-medium">Add Section</h4>
        <div className="grid gap-2">
          <Button
            variant="outline"
            className="justify-start"
            onClick={() => setMode("table")}
          >
            <LuTable />
            <span>Table Section</span>
          </Button>
          <Button
            variant="outline"
            className="justify-start"
            onClick={() => setMode("text")}
          >
            <LuText />
            <span>Text Section</span>
          </Button>
        </div>
      </div>
    );
  }

  if (mode === "table") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-medium">Add Table Section</h4>
          <Button variant="ghost" size="icon" onClick={() => setMode("select")}>
            <LuArrowLeft />
          </Button>
        </div>
        <Field>
          <FieldLabel>Table Title</FieldLabel>
          <Input
            value={tableTitle}
            onChange={(e) => setTableTitle(e.target.value)}
            placeholder="e.g., Hematology"
          />
        </Field>
        <Field>
          <FieldLabel>Initial Rows</FieldLabel>
          <Input
            type="number"
            min={1}
            max={20}
            value={rowCount}
            onChange={(e) => setRowCount(parseInt(e.target.value) || 1)}
          />
        </Field>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="flex-1"
            onClick={() => onAddTable(tableTitle || "Untitled Table", rowCount)}
          >
            Add Table
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Add Text Section</h4>
        <Button variant="ghost" size="icon" onClick={() => setMode("select")}>
          <LuArrowLeft className="h-4 w-4" />
        </Button>
      </div>
      <Field>
        <FieldLabel>Label</FieldLabel>
        <Input
          value={textLabel}
          onChange={(e) => setTextLabel(e.target.value)}
          placeholder="e.g., Remarks, Comments"
        />
      </Field>
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button
          className="flex-1"
          onClick={() => onAddText(textLabel || "Remarks")}
        >
          Add Text
        </Button>
      </div>
    </div>
  );
};

// Table Section Editor
const TableSectionEditor = ({
  section,
  onUpdateTitle,
  onAddRow,
  onRemoveRow,
  onUpdateCell,
  onRemove,
}: {
  section: TableSection;
  onUpdateTitle: (title: string) => void;
  onAddRow: () => void;
  onRemoveRow: (rowId: string) => void;
  onUpdateCell: (rowId: string, key: string, value: string) => void;
  onRemove: () => void;
}) => {
  return (
    <div>
      {/* Section Header */}
      <div className="flex items-center justify-between border-b bg-muted/50 p-3">
        <div className="flex items-center gap-2">
          <LuTable className="text-muted-foreground" />
          <Input
            value={section.title || ""}
            onChange={(e) => onUpdateTitle(e.target.value)}
            placeholder="Table Title"
            className="h-8 w-48 bg-background"
          />
        </div>
        <Button variant="destructive" size="icon" onClick={onRemove}>
          <LuX />
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-muted/30">
              {section.columns.map((col) => (
                <th
                  key={col.id}
                  className="px-3 py-2 text-left text-sm font-medium"
                  style={{ width: col.width }}
                >
                  {col.label}
                  {col.editable && (
                    <Badge variant="outline" className="ml-2 text-xs">
                      Input
                    </Badge>
                  )}
                </th>
              ))}
              <th className="w-10"></th>
            </tr>
          </thead>
          <tbody>
            {section.rows.map((row) => (
              <tr key={row.id} className="border-b last:border-0">
                {section.columns.map((col) => (
                  <td key={col.id} className="px-3 py-2">
                    {col.editable ? (
                      <div className="rounded-md border border-primary/20 bg-primary/10 px-2 py-1 text-sm text-muted-foreground italic">
                        (Result Input)
                      </div>
                    ) : (
                      <Input
                        value={row.cells[col.key] || ""}
                        onChange={(e) =>
                          onUpdateCell(row.id, col.key, e.target.value)
                        }
                        placeholder={col.label}
                        className="h-8"
                      />
                    )}
                  </td>
                ))}
                <td className="px-2">
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => onRemoveRow(row.id)}
                  >
                    <LuTrash />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Row Button */}
      <div className="border-t p-2">
        <Button variant="ghost" size="sm" onClick={onAddRow}>
          Add Row
        </Button>
      </div>
    </div>
  );
};

// Text Section Editor
const TextSectionEditor = ({
  section,
  onUpdateLabel,
  onRemove,
}: {
  section: TextSection;
  onUpdateLabel: (label: string) => void;
  onRemove: () => void;
}) => {
  return (
    <div>
      {/* Section Header */}
      <div className="flex items-center justify-between border-b bg-muted/50 p-3">
        <div className="flex items-center gap-2">
          <LuText className="text-muted-foreground" />
          <Input
            value={section.label}
            onChange={(e) => onUpdateLabel(e.target.value)}
            placeholder="Field Label"
            className="h-8 w-48 bg-background"
          />
        </div>
        <Button variant="destructive" size="icon" onClick={onRemove}>
          <LuX />
        </Button>
      </div>

      {/* Text Preview */}
      <div className="p-4">
        <div className="min-h-[60px] rounded-md border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-muted-foreground italic">
          (Text Input - {section.label})
        </div>
      </div>
    </div>
  );
};
