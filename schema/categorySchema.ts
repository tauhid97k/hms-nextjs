import { InferType, object, string } from "yup";

export const categorySchema = object({
  title: string().required("Title is required"),
  description: string().nullable().optional(),
});

export const updateCategorySchema = object({
  title: string().optional(),
  description: string().nullable().optional(),
});

export type CategorySchemaType = InferType<typeof categorySchema>;
export type UpdateCategorySchemaType = InferType<typeof updateCategorySchema>;
