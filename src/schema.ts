import { z } from 'zod'

export const buySchema = z.object({
  content: z.string().trim().min(1, "Required"),
  email: z.email("Invalid email"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{7,20}$/, "Invalid phone number"),
});

export const sellSchema = z.object({
  content: z.string().trim().min(1)
})