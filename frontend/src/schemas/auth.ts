import { z } from "zod";

const passwordField = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .max(128, "Cannot have a password of more than 128 characters");

export const registerSchema = z
  .object({
    email: z.email("Enter a valid email address"),
    password: passwordField,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: passwordField,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
