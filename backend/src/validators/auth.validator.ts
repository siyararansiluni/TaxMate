
import { z } from "zod";

export const registerSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Full name must contain at least 2 characters")
      .max(150, "Full name is too long"),

    email: z
      .string()
      .trim()
      .email("Please enter a valid email address")
      .max(255),

    nic: z
      .string()
      .trim()
      .min(1, "NIC is required")
      .max(20, "NIC is too long"),

    password: z
      .string()
       .min(8, "Password must contain at least 8 characters"),

    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const registerAdvisorSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must contain at least 2 characters")
    .max(150, "Full name is too long"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(255),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .max(20),
  qualification: z
    .string()
    .trim()
    .min(1, "Qualification is required")
    .max(150),
      nic: z
    .string()
    .trim()
    .min(1, "NIC is required")
    .max(20, "NIC is too long"),

  registration_number: z
    .string()
    .trim()
    .min(1, "Registration number is required")
    .max(150, "Registration number is too long"),
  experience: z
    .string()
    .trim()
    .min(1, "Experience is required")
    .max(50),
  password: z
    .string()
    .min(8, "Password must contain at least 8 characters"),
});

export type RegisterAdvisorInput = z.infer<typeof registerAdvisorSchema>;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(255),

  password: z
    .string()
    .min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const resendVerificationSchema = z.object({
  email: z.string().trim().email().max(255),
});

export type ResendVerificationInput = z.infer<
  typeof resendVerificationSchema
>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address").max(255),
});

export const completePasswordResetSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  password: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .max(128),
});

export type CompletePasswordResetInput = z.infer<
  typeof completePasswordResetSchema
>;