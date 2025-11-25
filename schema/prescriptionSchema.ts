import { array, boolean, date, object, string } from "yup";

// Prescription Item Schema (Medicines)
export const prescriptionItemSchema = object({
  medicineId: string().required("Medicine is required"),
  instructionId: string().nullable().optional(),
  duration: string().nullable().optional(),
  notes: string().nullable().optional(),
  isOptional: boolean().default(false),
});

// Prescription Test Schema
export const prescriptionTestSchema = object({
  testTypeId: string().required("Test is required"),
  notes: string().nullable().optional(),
  isOptional: boolean().default(false),
});

// Create Prescription Schema
export const createPrescriptionSchema = object({
  appointmentId: string().required("Appointment is required"),
  doctorId: string().required("Doctor is required"),
  notes: string().nullable().defined(),
  followUpDate: date().nullable().defined(),
  needsHospitalization: boolean().defined().default(false),
  hospitalizationNotes: string().nullable().defined().default(null),
  items: array(prescriptionItemSchema).defined().default([]),
  tests: array(prescriptionTestSchema).defined().default([]),
});

// Update Prescription Schema
export const updatePrescriptionSchema = object({
  notes: string().nullable().defined(),
  followUpDate: date().nullable().defined(),
  needsHospitalization: boolean().defined().default(false),
  hospitalizationNotes: string().nullable().defined().default(null),
  items: array(prescriptionItemSchema).defined().default([]),
  tests: array(prescriptionTestSchema).defined().default([]),
});
