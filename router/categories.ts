import { getPaginationQuery } from "@/lib/pagination";
import prisma from "@/lib/prisma";
import { categorySchema, updateCategorySchema } from "@/schema/categorySchema";
import { paginationSchema } from "@/schema/paginationSchema";
import { ORPCError } from "@orpc/server";
import { object, string } from "yup";
import { Prisma } from "../prisma/generated/client";
import { os } from "./context";

// Get Categories with pagination and search
export const getCategories = os
  .route({
    method: "GET",
    path: "/categories",
    summary: "Get all categories",
  })
  .input(
    paginationSchema.concat(
      object({
        search: string().optional(),
      }),
    ),
  )
  .handler(async ({ input }) => {
    const { skip, take, page, limit } = getPaginationQuery(input);

    // Build where clause
    const where: Prisma.categoriesWhereInput = {};

    // Search filter
    if (input.search) {
      where.OR = [
        { title: { contains: input.search, mode: "insensitive" as const } },
        {
          description: { contains: input.search, mode: "insensitive" as const },
        },
      ];
    }

    const [categories, total] = await prisma.$transaction([
      prisma.categories.findMany({
        where,
        skip,
        take,
        orderBy: {
          createdAt: "desc",
        },
      }),
      prisma.categories.count({ where }),
    ]);

    return {
      data: categories,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

// Get single category by ID
export const getCategory = os
  .route({
    method: "GET",
    path: "/categories/:id",
    summary: "Get category by ID",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    const category = await prisma.categories.findUnique({
      where: { id: input },
    });

    if (!category) {
      throw new ORPCError("NOT_FOUND", { message: "Category not found" });
    }

    return category;
  });

// Create Category
export const createCategory = os
  .route({
    method: "POST",
    path: "/categories",
    summary: "Create a new category",
  })
  .input(categorySchema)
  .handler(async ({ input }) => {
    // Check if category with same title already exists
    const existing = await prisma.categories.findFirst({
      where: { title: input.title },
    });

    if (existing) {
      throw new ORPCError("CONFLICT", {
        message: "Category with this title already exists",
      });
    }

    const category = await prisma.categories.create({
      data: {
        title: input.title,
        description: input.description || null,
      },
    });
    return category;
  });

// Update Category
export const updateCategory = os
  .route({
    method: "PATCH",
    path: "/categories/:id",
    summary: "Update a category",
  })
  .input(
    object({
      id: string().required(),
    }).concat(updateCategorySchema),
  )
  .handler(async ({ input }) => {
    const { id, ...data } = input;

    // Check if category exists
    const existing = await prisma.categories.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new ORPCError("NOT_FOUND", { message: "Category not found" });
    }

    // Check for title conflicts with other categories
    if (data.title) {
      const conflict = await prisma.categories.findFirst({
        where: {
          AND: [{ id: { not: id } }, { title: data.title }],
        },
      });

      if (conflict) {
        throw new ORPCError("CONFLICT", {
          message: "Category with this title already exists",
        });
      }
    }

    const category = await prisma.categories.update({
      where: { id },
      data,
    });

    return category;
  });

// Delete Category
export const deleteCategory = os
  .route({
    method: "DELETE",
    path: "/categories/:id",
    summary: "Delete a category",
  })
  .input(string().required())
  .handler(async ({ input }) => {
    // Check if category exists
    const category = await prisma.categories.findUnique({
      where: { id: input },
    });

    if (!category) {
      throw new ORPCError("NOT_FOUND", { message: "Category not found" });
    }

    await prisma.categories.delete({
      where: { id: input },
    });

    return { success: true, message: "Category deleted successfully" };
  });
