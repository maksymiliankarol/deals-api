import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { embed, experimental_decide } from "ai";
import { buySchema } from "../../lib/schema";

const buy = new Hono<{ Bindings: Env }>();

buy.post("/", zValidator("json", buySchema), async (c) => {
	const { content, email, phone, budget_min, budget_max } = c.req.valid("json");

	const { answers } = await experimental_decide({
		model: "baseten/elephant-1", // it can be different model like baseten/elephant-1
		state: content,
		questions: {
			hasContact: {
				type: "boolean",
				instructions:
					"Does this text reveal how to identify or contact its author, such as an email, phone number, link, social handle or company name, even if disguised? Budgets, quantities, dates, locations and product model numbers do not count.",
			},
		},
	});

	if (answers.hasContact.probability >= 0.5) {
		return c.json({ error: "Remove contact details from the description" }, 400);
	}

	const { embedding } = await embed({
		model: "cohere/embed-v5.0-fast",
		value: content,
		dimensions: 1536,
		providerOptions: { cohere: { inputType: "search_document" } },
	});

	const { meta } = await c.env.DB.prepare(
		"INSERT INTO buy (content, email, phone, budget_min, budget_max) VALUES (?, ?, ?, ?, ?)",
	)
		.bind(content, email, phone, budget_min, budget_max)
		.run();

	const id = meta.last_row_id;

	try {
		await c.env.VECTORIZE_BUY.upsert([{ id: String(id), values: embedding }]);
	} catch (error) {
		await c.env.DB.prepare("DELETE FROM buy WHERE id = ?").bind(id).run();
		throw error;
	}

	return c.json({ id }, 201);
});

export default buy;
