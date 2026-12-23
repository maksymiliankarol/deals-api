import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { unlockSchema } from "../../lib/schema";
import { getStripe, unlockPrice } from "../../lib/stripe";
import { WEB_ORIGINS } from "../../lib/origins";

const unlock = new Hono<{ Bindings: Env }>();

unlock.post("/", zValidator("json", unlockSchema), async (c) => {
	const { id, session_id } = c.req.valid("json");

	// A session ID means "I paid, give me the details".
	if (session_id) {
		// Check buy first: a listing only ever moves from buy to unlocked.
		const available = await c.env.DB.prepare("SELECT 1 FROM buy WHERE id = ?").bind(id).first();
		if (available) {
			return c.json({ status: "pending" }, 202);
		}

		const row = await c.env.DB.prepare(
			`SELECT buy_id AS id, content, email, phone, budget_min, budget_max, created_at
         FROM unlocked WHERE buy_id = ? AND stripe_session_id = ?`,
		)
			.bind(id, session_id)
			.first();

		return row ? c.json(row) : c.json({ error: "No longer available" }, 410);
	}

	const listing = await c.env.DB.prepare(
		`SELECT budget_min, budget_max FROM buy WHERE id = ? AND created_at > datetime('now', '-7 days')`,
	)
		.bind(id)
		.first<{ budget_min: number; budget_max: number }>();
	if (!listing) {
		return c.json({ error: "Not found" }, 404);
	}

	const origin = new URL(c.req.url).origin;
	const web = c.req.header("origin");
	const back = web && WEB_ORIGINS.includes(web) ? `${web}/sell` : undefined;

	const session = await getStripe(c.env).checkout.sessions.create({
		mode: "payment",
		line_items: [
			{
				quantity: 1,
				price_data: {
					currency: "usd",
					unit_amount: unlockPrice(listing.budget_min, listing.budget_max),
					product_data: { name: `Contact details for listing #${id}` },
				},
			},
		],
		metadata: { buy_id: String(id) },
		success_url: back ?? `${origin}/unlock/paid`,
		cancel_url: back ?? `${origin}/unlock/cancelled`,
		expires_at: Math.floor(Date.now() / 1000) + 35 * 60,
	});
	if (!session.url) {
		throw new Error("Stripe returned no checkout URL");
	}

	return c.json({ checkout_url: session.url, session_id: session.id }, 402);
});

const page = (message: string) =>
	`<!doctype html><meta charset="utf-8"><title>deals</title><p>${message}</p>`;

unlock.get("/paid", (c) =>
	c.html(page("Payment received. Return to your terminal; deals will finish on its own.")),
);
unlock.get("/cancelled", (c) => c.html(page("Payment cancelled. You have not been charged.")));

export default unlock;
