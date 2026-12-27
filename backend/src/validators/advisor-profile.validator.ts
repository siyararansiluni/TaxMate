import { z } from "zod";

const serviceOptions = [
  "Individual Tax Consultation",
  "Tax Return Preparation",
  "Tax Planning and Advisory",
  "Income Tax Compliance",
  "Review of Tax Assessments",
] as const;

export const advisorProfileUpdateSchema = z
  .object({
    full_name: z.string().trim().min(2).max(150).optional(),
    phone: z.string().trim().max(20).nullable().optional(),
    nic: z.string().trim().max(20).nullable().optional(),
    qualifications: z.string().trim().max(150).nullable().optional(),
    experience_years: z.number().int().min(0).max(70).nullable().optional(),
    location: z.string().trim().max(150).nullable().optional(),
    about: z.string().trim().max(300).nullable().optional(),
    services: z.array(z.enum(serviceOptions)).max(5).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one profile field to update",
  });

export type AdvisorProfileUpdate = z.infer<
  typeof advisorProfileUpdateSchema
>;