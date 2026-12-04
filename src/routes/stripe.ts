import { Hono } from 'hono'
import Stripe from 'stripe'
import { getStripe } from '../stripe'

const stripeRoutes = new Hono<{ Bindings: CloudflareBindings }>()

stripeRoutes.post('/webhook', async (c) => {
  const signature = c.req.header('stripe-signature')
  if (!signature) return c.json({ error: 'Missing signature' }, 400)

  // The signature covers the exact bytes Stripe sent, so read the raw text.
  const body = await c.req.text()

  let event: Stripe.Event
  try {
    event = await getStripe(c.env).webhooks.constructEventAsync(
      body,
      signature,
      c.env.STRIPE_WEBHOOK_SECRET,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    )
  } catch {
    return c.json({ error: 'Invalid signature' }, 400)
  }

  if (
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.async_payment_succeeded'
  ) {
    const session = event.data.object
    const buyId = Number(session.metadata?.buy_id)

    if (session.payment_status === 'paid' && Number.isInteger(buyId)) {
      await c.env.DB
        .prepare(
          `INSERT INTO unlocked (stripe_session_id, buy_id, amount_total, currency)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(stripe_session_id) DO NOTHING`,
        )
        .bind(session.id, buyId, session.amount_total ?? 0, session.currency ?? 'unknown')
        .run()
    }
  }

  return c.json({ received: true })
})

export default stripeRoutes