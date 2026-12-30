import { z } from "zod";

export const idSchema = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/, "Invalid id");

export const createOrgSchema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(80),
  description: z.string().trim().max(500).optional().default(""),
  // Only http(s): a "javascript:" URL would be an XSS risk when rendered as a link.
  website: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Must start with http:// or https://")
    .optional()
    .default(""),
});

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(["admin", "organizer"]),
});

export const roleSchema = z.object({ role: z.enum(["admin", "organizer"]) });
export const transferSchema = z.object({ targetUid: idSchema });

export const inviteTokenSchema = z.object({
  inviteId: idSchema,
  token: z.string().regex(/^[A-Za-z0-9_-]{20,100}$/),
});