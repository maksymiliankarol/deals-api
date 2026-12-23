import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { embed } from "ai";
import { companySchema } from "../../lib/schema";

const companies = new Hono<{ Bindings: Env }>();

companies.post("/", zValidator("json", companySchema), async (c) => {
	const { name, email, website, description } = c.req.valid("json");

	const { embedding } = await embed({
		model: "cohere/embed-v5.0-fast",
		value: description,
		dimensions: 1536,
		providerOptions: { cohere: { inputType: "search_document" } },
	});

	const row =
		await c.env.DB.prepare(`INSERT INTO companies (name, email, website, description) VALUES (?, ?, ?, ?)
      ON CONFLICT(email) DO NOTHING RETURNING id`)
			.bind(name, email, website ?? null, description)
			.first<{ id: number }>();
	if (!row) {
		return c.json({ error: "Email already exists" }, 409);
	}

	try {
		await c.env.VECTORIZE_COMPANIES.upsert([{ id: String(row.id), values: embedding }]);
	} catch (error) {
		await c.env.DB.prepare("DELETE FROM companies WHERE id = ?").bind(row.id).run();
		throw error;
	}

	return c.json({ id: row.id }, 201);
});

export default companies;
