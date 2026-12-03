import { z } from "zod";

export const signupSchema = z.object({
  displayName: z.string().trim().min(2, "At least 2 characters").max(60),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters").max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const forgotSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
});

export const initUserSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
});