import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { unlockSchema } from '../schema'
import { getStripe, UNLOCK_PRICE } from '../stripe'

const unlock = new Hono<{ Bindings: CloudflareBindings }>()

unlock.post('/', zValidator('json', unlockSchema), async (c) => {
  const { id, session_id } = c.req.valid('json')

  // A session ID means "I paid, give me the details".
  if (session_id) {
    const row = await c.env.DB
      .prepare(
        `SELECT b.id, b.content, b.email, b.phone, b.created_at
         FROM unlocked u JOIN buy b ON b.id = u.buy_id
         WHERE u.stripe_session_id = ? AND u.buy_id = ?`,
      )
      .bind(session_id, id)
      .first<{ id: number; content: string; email: string; phone: string; created_at: string }>()

    if (row) return c.json(row)
    return c.json({ status: 'pending' }, 202)
  }

  const exists = await c.env.DB
    .prepare('SELECT 1 FROM buy WHERE id = ?')
    .bind(id)
    .first()
  if (!exists) return c.json({ error: 'Not found' }, 404)

  const origin = new URL(c.req.url).origin
  const session = await getStripe(c.env).checkout.sessions.create({
    mode: 'payment',
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: UNLOCK_PRICE.currency,
          unit_amount: UNLOCK_PRICE.amount,
          product_data: { name: `Contact details for listing #${id}` },
        },
      },
    ],
    metadata: { buy_id: String(id) },
    success_url: `${origin}/unlock/paid`,
    cancel_url: `${origin}/unlock/cancelled`,
    expires_at: Math.floor(Date.now() / 1000) + 35 * 60,
  })
  if (!session.url) throw new Error('Stripe returned no checkout URL')

  return c.json({ checkout_url: session.url, session_id: session.id }, 402)
})

const page = (message: string) =>
  `<!doctype html><meta charset="utf-8"><title>deals</title><p>${message}</p>`

unlock.get('/paid', (c) =>
  c.html(page('Payment received. Return to your terminal; deals will finish on its own.')),
)
unlock.get('/cancelled', (c) => c.html(page('Payment cancelled. You have not been charged.')))

export default unlock