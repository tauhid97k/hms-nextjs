"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { formatDateTime } from "@/lib/date-format";
import { client } from "@/lib/orpc";
import { createSafeClient } from "@orpc/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  LuArchive,
  LuCheck,
  LuEllipsisVertical,
  LuRotateCcw,
  LuTrash,
} from "react-icons/lu";
import { toast } from "sonner";

const safeClient = createSafeClient(client);

type Template = {
  id: string;
  name: string;
  isDefault: boolean;
  isActive: boolean;
  updatedAt: string | Date;
};

type TestTypeWithTemplates = {
  id: string;
  name: string;
  code: string;
  templates: Template[];
};

interface ViewTemplatesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  testType: TestTypeWithTemplates | null;
  onCreateNew: () => void;
}

export const ViewTemplatesModal = ({
  open,
  onOpenChange,
  testType,
  onCreateNew,
}: ViewTemplatesModalProps) => {
  const router = useRouter();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  if (!testType) return null;

  const handleSetDefault = async (templateId: string) => {
    const { error } = await safeClient.testTemplates.setDefault(templateId);
    if (error) {
      toast.error(error.message || "Failed to set default template");
      return;
    }
    toast.success("Default template updated");
    router.refresh();
  };

  const handleToggleStatus = async (templateId: string) => {
    const { error } = await safeClient.testTemplates.toggleStatus(templateId);
    if (error) {
      toast.error(error.message || "Failed to toggle template status");
      return;
    }
    toast.success("Template status updated");
    router.refresh();
  };

  const handleDelete = async () => {
    if (!selectedTemplate) return;

    setIsDeleting(true);
    const { error } = await safeClient.testTemplates.delete(
      selectedTemplate.id,
    );
    if (error) {
      toast.error(error.message || "Failed to delete template");
      setIsDeleting(false);
      return;
    }
    toast.success("Template deleted");
    setDeleteDialogOpen(false);
    setSelectedTemplate(null);
    setIsDeleting(false);
    router.refresh();
  };

  const openDeleteDialog = (template: Template) => {
    setSelectedTemplate(template);
    setDeleteDialogOpen(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Templates for {testType.name}</DialogTitle>
            <DialogDescription>
              Manage report templates for this test type. The default template
              will be used when creating new test results.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {testType.templates.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                <p>No templates created yet.</p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={onCreateNew}
                >
                  Create First Template
                </Button>
              </div>
            ) : (
              <div className="divide-y rounded-md border">
                {testType.templates.map((template) => (
                  <div
                    key={template.id}
                    className={`flex items-center justify-between p-4 ${
                      !template.isActive ? "bg-muted/50 opacity-60" : ""
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{template.name}</span>
                        {template.isDefault && (
                          <Badge variant="default">Default</Badge>
                        )}
                        {!template.isActive && (
                          <Badge variant="secondary">Archived</Badge>
                        )}
                      </div>
                      <div className="mt-1 text-sm text-muted-foreground">
                        Last updated: {formatDateTime(template.updatedAt)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onOpenChange(false);
                          router.push(
                            `/dashboard/test-templates/${template.id}/edit`,
                          );
                        }}
                      >
                        Edit
                      </Button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="icon">
                            <LuEllipsisVertical />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {!template.isDefault && template.isActive && (
                            <DropdownMenuItem
                              onClick={() => handleSetDefault(template.id)}
                            >
                              <LuCheck />
                              <span>Set as Default</span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => handleToggleStatus(template.id)}
                          >
                            {template.isActive ? (
                              <LuArchive />
                            ) : (
                              <LuRotateCcw />
                            )}
                            <span>
                              {template.isActive ? "Archive" : "Restore"}
                            </span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => openDeleteDialog(template)}
                          >
                            <LuTrash />
                            <span>Delete</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {testType.templates.length > 0 && (
              <div className="flex justify-end">
                <Button variant="outline" onClick={onCreateNew}>
                  Add Template
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{selectedTemplate?.name}
              &quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              isLoading={isDeleting}
              className={buttonVariants({ variant: "destructive" })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
