import prisma from "@/lib/prisma";
import { ORPCError } from "@orpc/client";
import { array, boolean, mixed, object, string } from "yup";
import { protectedOS } from "./context";

// Validation schema for template content
const templateContentSchema = object({
  sections: array()
    .of(
      object({
        type: string().oneOf(["table", "text"]).required(),
        id: string().required(),
        title: string().optional(),
        label: string().optional(),
        placeholder: string().optional(),
        rows: mixed().optional(), // number for text, array for table
        columns: array().optional(),
      }),
    )
    .required(),
});

// Create template schema
const createTemplateSchema = object({
  testTypeId: string().required("Test type is required"),
  name: string().required("Template name is required"),
  content: templateContentSchema.required("Template content is required"),
  isDefault: boolean().default(false),
});

// Update template schema
const updateTemplateSchema = object({
  name: string().optional(),
  content: templateContentSchema.optional(),
  isDefault: boolean().optional(),
  isActive: boolean().optional(),
});

/**
 * Get all test types with their template counts (grouped view)
 */
export const getTestTypesWithTemplates = protectedOS
  .route({
    method: "GET",
    path: "/test-templates/grouped",
    summary: "Get test types with template counts",
  })
  .input(
    object({
      page: string().default("1"),
      limit: string().default("10"),
      search: string().optional(),
    }),
  )
  .handler(async ({ input }) => {
    const page = parseInt(input.page);
    const limit = Math.min(parseInt(input.limit), 100);
    const skip = (page - 1) * limit;

    const where = input.search
      ? {
          OR: [
            { name: { contains: input.search, mode: "insensitive" as const } },
            { code: { contains: input.search, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [testTypes, total] = await Promise.all([
      prisma.test_types.findMany({
        where,
        include: {
          lab: { select: { id: true, name: true } },
          templates: {
            select: {
              id: true,
              name: true,
              isDefault: true,
              isActive: true,
              updatedAt: true,
            },
            orderBy: { isDefault: "desc" },
          },
        },
        orderBy: { name: "asc" },
        skip,
        take: limit,
      }),
      prisma.test_types.count({ where }),
    ]);

    // Transform to include template count and default template name
    const data = testTypes.map((testType) => ({
      id: testType.id,
      name: testType.name,
      code: testType.code,
      labId: testType.labId,
      lab: testType.lab,
      templateCount: testType.templates.length,
      activeCount: testType.templates.filter((t) => t.isActive).length,
      defaultTemplate:
        testType.templates.find((t) => t.isDefault)?.name || null,
      templates: testType.templates,
    }));

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

/**
 * Get templates for a specific test type
 */
export const getTemplatesByTestType = protectedOS
  .route({
    method: "GET",
    path: "/test-templates/by-test-type/:testTypeId",
    summary: "Get templates for a test type",
  })
  .input(string().required())
  .handler(async ({ input: testTypeId }) => {
    const templates = await prisma.test_templates.findMany({
      where: { testTypeId },
      include: {
        testType: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });

    return templates;
  });

/**
 * Get a single template by ID
 */
export const getTemplate = protectedOS
  .route({
    method: "GET",
    path: "/test-templates/:id",
    summary: "Get a template by ID",
  })
  .input(string().required())
  .handler(async ({ input: id }) => {
    const template = await prisma.test_templates.findUnique({
      where: { id },
      include: {
        testType: { select: { id: true, name: true, code: true } },
      },
    });

    if (!template) {
      throw new ORPCError("NOT_FOUND", { message: "Template not found" });
    }

    return template;
  });

/**
 * Create a new template
 */
export const createTemplate = protectedOS
  .route({
    method: "POST",
    path: "/test-templates",
    summary: "Create a new template",
  })
  .input(createTemplateSchema)
  .handler(async ({ input }) => {
    // Verify test type exists
    const testType = await prisma.test_types.findUnique({
      where: { id: input.testTypeId },
    });

    if (!testType) {
      throw new ORPCError("NOT_FOUND", { message: "Test type not found" });
    }

    // If this is set as default, unset other defaults for this test type
    if (input.isDefault) {
      await prisma.test_templates.updateMany({
        where: { testTypeId: input.testTypeId, isDefault: true },
        data: { isDefault: false },
      });
    }

    // Create the template
    const template = await prisma.test_templates.create({
      data: {
        testTypeId: input.testTypeId,
        name: input.name,
        content: input.content as object,
        isDefault: input.isDefault,
      },
      include: {
        testType: { select: { id: true, name: true, code: true } },
      },
    });

    return template;
  });

/**
 * Update a template
 */
export const updateTemplate = protectedOS
  .route({
    method: "PUT",
    path: "/test-templates/:id",
    summary: "Update a template",
  })
  .input(
    object({
      id: string().required(),
      data: updateTemplateSchema,
    }),
  )
  .handler(async ({ input }) => {
    const existing = await prisma.test_templates.findUnique({
      where: { id: input.id },
    });

    if (!existing) {
      throw new ORPCError("NOT_FOUND", { message: "Template not found" });
    }

    // If setting as default, unset other defaults for this test type
    if (input.data.isDefault === true) {
      await prisma.test_templates.updateMany({
        where: {
          testTypeId: existing.testTypeId,
          isDefault: true,
          id: { not: input.id },
        },
        data: { isDefault: false },
      });
    }

    const template = await prisma.test_templates.update({
      where: { id: input.id },
      data: {
        ...(input.data.name && { name: input.data.name }),
        ...(input.data.content && { content: input.data.content as object }),
        ...(input.data.isDefault !== undefined && {
          isDefault: input.data.isDefault,
        }),
        ...(input.data.isActive !== undefined && {
          isActive: input.data.isActive,
        }),
      },
      include: {
        testType: { select: { id: true, name: true, code: true } },
      },
    });

    return template;
  });

/**
 * Set a template as default
 */
export const setDefaultTemplate = protectedOS
  .route({
    method: "PUT",
    path: "/test-templates/:id/set-default",
    summary: "Set a template as default",
  })
  .input(string().required())
  .handler(async ({ input: id }) => {
    const template = await prisma.test_templates.findUnique({
      where: { id },
    });

    if (!template) {
      throw new ORPCError("NOT_FOUND", { message: "Template not found" });
    }

    // Unset other defaults and set this one
    await prisma.$transaction([
      prisma.test_templates.updateMany({
        where: { testTypeId: template.testTypeId, isDefault: true },
        data: { isDefault: false },
      }),
      prisma.test_templates.update({
        where: { id },
        data: { isDefault: true },
      }),
    ]);

    return { success: true };
  });

/**
 * Toggle template active status
 */
export const toggleTemplateStatus = protectedOS
  .route({
    method: "PUT",
    path: "/test-templates/:id/toggle-status",
    summary: "Toggle template active status",
  })
  .input(string().required())
  .handler(async ({ input: id }) => {
    const template = await prisma.test_templates.findUnique({
      where: { id },
    });

    if (!template) {
      throw new ORPCError("NOT_FOUND", { message: "Template not found" });
    }

    // Don't allow archiving the default template
    if (template.isActive && template.isDefault) {
      throw new ORPCError("BAD_REQUEST", {
        message:
          "Cannot archive the default template. Set another template as default first.",
      });
    }

    const updated = await prisma.test_templates.update({
      where: { id },
      data: { isActive: !template.isActive },
    });

    return updated;
  });

/**
 * Delete a template
 */
export const deleteTemplate = protectedOS
  .route({
    method: "DELETE",
    path: "/test-templates/:id",
    summary: "Delete a template",
  })
  .input(string().required())
  .handler(async ({ input: id }) => {
    const template = await prisma.test_templates.findUnique({
      where: { id },
      include: { _count: { select: { testResults: true } } },
    });

    if (!template) {
      throw new ORPCError("NOT_FOUND", { message: "Template not found" });
    }

    // Don't allow deletion if template has results
    if (template._count.testResults > 0) {
      throw new ORPCError("BAD_REQUEST", {
        message:
          "Cannot delete template with existing test results. Consider archiving it instead.",
      });
    }

    // Don't allow deleting the default template
    if (template.isDefault) {
      throw new ORPCError("BAD_REQUEST", {
        message:
          "Cannot delete the default template. Set another template as default first.",
      });
    }

    await prisma.test_templates.delete({ where: { id } });

    return { success: true };
  });

/**
 * Get default template for a test type (used when creating results)
 */
export const getDefaultTemplate = protectedOS
  .route({
    method: "GET",
    path: "/test-templates/default/:testTypeId",
    summary: "Get default template for a test type",
  })
  .input(string().required())
  .handler(async ({ input: testTypeId }) => {
    // First try to find the default template
    let template = await prisma.test_templates.findFirst({
      where: { testTypeId, isDefault: true, isActive: true },
      include: {
        testType: { select: { id: true, name: true, code: true } },
      },
    });

    // If no default, get any active template
    if (!template) {
      template = await prisma.test_templates.findFirst({
        where: { testTypeId, isActive: true },
        include: {
          testType: { select: { id: true, name: true, code: true } },
        },
      });
    }

    if (!template) {
      throw new ORPCError("NOT_FOUND", {
        message: "No active template found for this test type",
      });
    }

    return template;
  });

/**
 * Get active templates for a test type (for result entry)
 */
export const getActiveTemplates = protectedOS
  .route({
    method: "GET",
    path: "/test-templates/active/:testTypeId",
    summary: "Get active templates for a test type",
  })
  .input(string().required())
  .handler(async ({ input: testTypeId }) => {
    const templates = await prisma.test_templates.findMany({
      where: { testTypeId, isActive: true },
      select: {
        id: true,
        name: true,
        isDefault: true,
        content: true,
      },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    });

    return templates;
  });
