# Metalogrom Deals

A demand-led marketplace for high-ticket B2B purchases: used machinery, custom manufacturing, specialist services and more.

Buyers describe what they need in plain text. Sellers search with plain text too, and pay to get the buyer's contact details. No catalog and no filters.

## How it works

1. **Buy:** a buyer posts a description, budget range, email and phone. Posting is free.
2. **Sell:** a seller describes what they offer and gets the closest matching requests.
3. **Unlock:** the seller pays through Stripe and receives the buyer's email and phone.

## Rules

- The buyer is never charged.
- Each listing is sold only once. If someone else paid first, the later payment is refunded.
- The unlock price is 0.5% of the budget midpoint, from $10 to $500.
- The maximum budget can be at most 5x the minimum.
- Contact details are not allowed in the description.
- Listings can be found for 7 days. Unsold ones are deleted after 8 days.
- Payment never affects matching.

## Stack

[Hono](https://hono.dev) on Cloudflare Workers, with D1 (data), Vectorize (semantic search), AI models for contact detection, embeddings and reranking, and Stripe (payments).

The command-line client is [deals-cli](https://github.com/maksymiliankarol/deals-cli).

## Development

```bash
pnpm install
pnpm dev
pnpm typecheck
```

Put local values for `STRIPE_SECRET_KEY` , `AI_GATEWAY_API_KEY`, `ADMIN_KEY`, and `STRIPE_WEBHOOK_SECRET` in `.dev.vars`.

## Deployment

```bash
pnpm typecheck
pnpm vp check --fix
pnpm check
pnpm cf deploy --secrets-file .env.production
```

The Stripe webhook URL is `https://deals-api.metalogrom.com/payment`.
