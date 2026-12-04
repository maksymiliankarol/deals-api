import Stripe from 'stripe'

// Price of one unlock in the smallest currency unit (500 = 5.00).
export const UNLOCK_PRICE = { amount: 500, currency: 'usd' }

export const getStripe = (env: CloudflareBindings) =>
  new Stripe(env.STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient() })