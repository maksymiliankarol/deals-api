import { z } from 'zod'

export const buySchema = z.object({
  content: z.string().trim().min(1),
  email: z.email(),
  phone: z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/)
})

export const sellSchema = z.object({
  content: z.string().trim().min(1)
})