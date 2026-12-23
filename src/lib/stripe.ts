import Stripe from "stripe";

const RATE = 0.005; // 0.5% of the budget midpoint
const MIN_CENTS = 1000;
const MAX_CENTS = 50_000;

// Unlock price in US cents
export const unlockPrice = (min: number, max: number) => {
	const cents = Math.round(((min + max) / 2) * RATE * 100);
	return Math.min(Math.max(cents, MIN_CENTS), MAX_CENTS);
};

export const getStripe = (env: Env) =>
	new Stripe(env.STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient() });
