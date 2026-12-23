import { z } from "zod";

const content = z
	.string()
	.trim()
	.min(10, "Too short (min 10 characters)")
	.max(1000, "Too long (max 1000 characters)");
const contactInfo =
	/\S@\S+\.\S|https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|eu|pl|de)\b|\d(?:[\s.()-]{0,2}\d){8,}/i;
const amount = z.number().int().positive().max(1_000_000_000);

export const buySchema = z
	.object({
		content: content.refine(
			(text) => !contactInfo.test(text),
			"Remove contact details from the description",
		),
		email: z.email("Invalid email").max(254),
		phone: z
			.string()
			.trim()
			.regex(/^\+?[\d\s()-]{7,20}$/, "Invalid phone number"),
		budget_min: amount,
		budget_max: amount,
	})
	.refine((b) => b.budget_min <= b.budget_max, "Invalid budget range")
	.refine((b) => b.budget_max <= b.budget_min * 5, "Budget max can be at most 5x the min");

export const sellSchema = z.object({ content });

export const unlockSchema = z.object({
	id: z.number().int().positive(),
	session_id: z.string().startsWith("cs_").max(255).optional(),
});

export const companySchema = z.object({
	name: z.string().trim().min(1).max(200),
	email: z.email().max(254),
	website: z.httpUrl().max(500).optional(),
	description: content,
});
