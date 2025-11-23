import { boolean, mixed, number, object, string } from "yup";

// Enums matching Prisma schema
export const genderEnum = ["MALE", "FEMALE", "OTHER"] as const;
export const bloodGroupEnum = [
  "A_POSITIVE",
  "A_NEGATIVE",
  "B_POSITIVE",
  "B_NEGATIVE",
  "AB_POSITIVE",
  "AB_NEGATIVE",
  "O_POSITIVE",
  "O_NEGATIVE",
] as const;

export const createPatientSchema = object({
  name: string()
    .required("Name is required")
    .min(2, "Name must be at least 2 characters"),
  age: number()
    .required("Age is required")
    .min(1, "Age must be at least 1")
    .max(150, "Age must be at most 150")
    .integer("Age must be a whole number"),
  phone: string()
    .required("Phone number is required")
    .matches(
      /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/im,
      "Invalid phone number format",
    ),
  gender: mixed<(typeof genderEnum)[number]>()
    .oneOf(genderEnum, "Invalid gender")
    .nullable()
    .default(null),
  bloodGroup: mixed<(typeof bloodGroupEnum)[number]>()
    .oneOf(bloodGroupEnum, "Invalid blood group")
    .nullable()
    .default(null),
  email: string().email("Invalid email format").nullable().default(null),
  address: string().nullable().default(null),
  notes: string().nullable().default(null),
  isActive: boolean().default(true),
});

export const updatePatientSchema = object({
  name: string()
    .min(2, "Name must be at least 2 characters")
    .defined()
    .optional(),
  age: number()
    .min(1, "Age must be at least 1")
    .max(150, "Age must be at most 150")
    .integer("Age must be a whole number")
    .defined()
    .optional(),
  phone: string()
    .matches(
      /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/im,
      "Invalid phone number format",
    )
    .defined()
    .optional(),
  gender: mixed<(typeof genderEnum)[number]>()
    .oneOf(genderEnum, "Invalid gender")
    .nullable()
    .defined()
    .optional(),
  bloodGroup: mixed<(typeof bloodGroupEnum)[number]>()
    .oneOf(bloodGroupEnum, "Invalid blood group")
    .nullable()
    .defined()
    .optional(),
  email: string().email("Invalid email format").nullable().defined().optional(),
  address: string().nullable().defined().optional(),
  notes: string().nullable().defined().optional(),
  isActive: boolean().defined().optional(),
}).noUnknown();

export type CreatePatientSchemaType = typeof createPatientSchema.__outputType;
export type UpdatePatientSchemaType = typeof updatePatientSchema.__outputType;
