import { z } from "zod";

// Mirrors the Firestore rule. The rule is the real enforcement;
// this just gives users friendly errors before the request is sent.
export const profileSchema = z.object({
  displayName: z.string().trim().min(2, "At least 2 characters").max(60, "Max 60 characters"),
  bio: z.string().trim().max(500, "Max 500 characters"),
});