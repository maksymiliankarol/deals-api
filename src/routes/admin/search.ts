import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { embed, rerank } from "ai";
import { z } from "zod";

const search = new Hono<{ Bindings: Env }>();

search.post("/", zValidator("json", z.object({ id: z.number().int().positive() })), async (c) => {
	const listing = await c.env.DB.prepare("SELECT content FROM buy WHERE id = ?")
		.bind(c.req.valid("json").id)
		.first<{ content: string }>();
	if (!listing) {
		return c.json({ error: "Not found" }, 404);
	}

	const { embedding } = await embed({
		model: "cohere/embed-v5.0-fast",
		value: listing.content,
		dimensions: 1536,
		providerOptions: { cohere: { inputType: "search_query" } },
	});

	const { matches } = await c.env.VECTORIZE_COMPANIES.query(embedding, { topK: 20 });
	if (!matches.length) {
		return c.json([]);
	}

	const { results } =
		await c.env.DB.prepare(`SELECT id, name, email, website, description FROM companies
      WHERE id IN (${matches.map(() => "?").join(",")})`)
			.bind(...matches.map((m) => Number(m.id)))
			.all<{
				id: number;
				name: string;
				email: string;
				website: string | null;
				description: string;
			}>();
	if (!results.length) {
		return c.json([]);
	}

	const { ranking } = await rerank({
		model: "cohere/rerank-v5-fast",
		query: listing.content,
		documents: results.map((r) => r.description),
	});

	return c.json(ranking.map((r) => ({ ...results[r.originalIndex], score: r.score })));
});

export default search;
