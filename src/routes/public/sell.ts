import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { embed, rerank } from "ai";
import { sellSchema } from "../../lib/schema";

const sell = new Hono<{ Bindings: Env }>();

sell.post("/", zValidator("json", sellSchema), async (c) => {
	const { content } = c.req.valid("json");

	const { embedding } = await embed({
		model: "cohere/embed-v5.0-fast",
		value: content,
		dimensions: 1536,
		providerOptions: { cohere: { inputType: "search_query" } },
	});

	const { matches } = await c.env.VECTORIZE_BUY.query(embedding, { topK: 20 });
	if (!matches.length) {
		return c.json([]);
	}

	const { results } =
		await c.env.DB.prepare(`SELECT id, content, budget_min, budget_max, created_at FROM buy
      WHERE id IN (${matches.map(() => "?").join(",")}) AND created_at > datetime('now', '-7 days')`)
			.bind(...matches.map((m) => Number(m.id)))
			.all<{
				id: number;
				content: string;
				budget_min: number;
				budget_max: number;
				created_at: string;
			}>();

	if (!results.length) {
		return c.json([]);
	}

	const { ranking } = await rerank({
		model: "cohere/rerank-v5-fast",
		query: content,
		documents: results.map((r) => r.content),
	});

	return c.json(ranking.map((r) => ({ ...results[r.originalIndex], score: r.score })));
});

export default sell;
