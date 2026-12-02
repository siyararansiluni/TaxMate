
import { z } from "zod";

export const createIncomeSchema = z.object({
  category_id: z.uuid(),
  tax_period_id: z.uuid(),
  employment_id: z.uuid().nullable().optional(),
  amount: z.coerce.number().positive(),
  income_date: z.iso.date(),
  description: z.string().trim().max(500).nullable().optional(),
});

export const updateIncomeSchema = createIncomeSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });