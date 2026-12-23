import { Hono } from "hono";
import Stripe from "stripe";
import { getStripe } from "../../lib/stripe";

const payment = new Hono<{ Bindings: Env }>();

// Stripe webhook url must be: https://deals-api.metalogrom.com/payment
payment.post("/", async (c) => {
	const signature = c.req.header("stripe-signature");
	if (!signature) {
		return c.json({ error: "Missing signature" }, 400);
	}

	// The signature covers the exact bytes Stripe sent, so read the raw text.
	const body = await c.req.text();

	let event: Stripe.Event;
	try {
		event = await getStripe(c.env).webhooks.constructEventAsync(
			body,
			signature,
			c.env.STRIPE_WEBHOOK_SECRET,
			undefined,
			Stripe.createSubtleCryptoProvider(),
		);
	} catch {
		return c.json({ error: "Invalid signature" }, 400);
	}

	if (
		event.type !== "checkout.session.completed" &&
		event.type !== "checkout.session.async_payment_succeeded"
	) {
		return c.json({ received: true });
	}

	const session = event.data.object;
	const buyId = Number(session.metadata?.buy_id);
	if (session.payment_status !== "paid" || !Number.isInteger(buyId)) {
		return c.json({ received: true });
	}

	const db = c.env.DB;
	await db.batch([
		db
			.prepare(
				`INSERT INTO unlocked (buy_id, stripe_session_id, content, email, phone, budget_min, budget_max, created_at, amount_total, currency)
				 SELECT id, ?, content, email, phone, budget_min, budget_max, created_at, ?, ? FROM buy WHERE id = ?
				 ON CONFLICT DO NOTHING`,
			)
			.bind(session.id, session.amount_total ?? 0, session.currency ?? "unknown", buyId),
		db.prepare("DELETE FROM buy WHERE id = ?").bind(buyId),
	]);

	const sold = await db
		.prepare("SELECT stripe_session_id FROM unlocked WHERE buy_id = ?")
		.bind(buyId)
		.first<{ stripe_session_id: string }>();

	if (sold?.stripe_session_id === session.id) {
		await c.env.VECTORIZE_BUY.deleteByIds([String(buyId)]);
		return c.json({ received: true });
	}

	// Someone else got this listing first, so refund this buyer.
	const paymentIntent = session.payment_intent;
	if (typeof paymentIntent !== "string") {
		throw new Error("Missing payment intent");
	}

	try {
		await getStripe(c.env).refunds.create(
			{ payment_intent: paymentIntent },
			{ idempotencyKey: session.id },
		);
	} catch (error) {
		// A repeated webhook may find it already refunded.
		const alreadyRefunded =
			typeof error === "object" &&
			error !== null &&
			"code" in error &&
			error.code === "charge_already_refunded";
		if (!alreadyRefunded) {
			throw error;
		}
	}
	return c.json({ received: true });
});

export default payment;
