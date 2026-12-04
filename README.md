# Deals API

Matches sellers to buyers with semantic search. Built on Cloudflare Workers, Hono, D1, Vectorize and the Vercel AI SDK (Cohere embeddings and reranking).

## Endpoints

### `POST /buy`

Registers a buyer's request.

```json
{ "content": "Looking for a used road bike", "email": "a@b.com", "phone": "+48 123 456 789" }
```

Returns `201 { "id": 1 }`. Email and phone are stored but never exposed.

### `POST /sell`

Finds buyers for what a seller has.

```json
{ "content": "Selling a 2019 Trek road bike" }
```

Returns up to 20 matches, ranked by relevance:

```json
[{ "id": 1, "content": "...", "created_at": "...", "score": 0.93 }]
```

All endpoints are rate limited to 100 requests per 60 seconds per IP.

## Setup

```bash
pnpm install
pnpm wrangler d1 migrations apply deals-db --local
pnpm dev
```

Generate binding types after changing `wrangler.jsonc`:

```bash
pnpm cf-typegen
```

## Deploy

```bash
pnpm wrangler d1 migrations apply deals-db --remote
pnpm deploy
```

## Vectorize

The index must match the embedding size (1536 dimensions). Create it once:

```bash
pnpm wrangler vectorize create deals-buy-listings --dimensions=1536 --metric=cosine
```

## Models

- Embed: `cohere/embed-v5.0-fast`
- Rerank: `cohere/rerank-v5-fast`

## Stripe

```bash
stripe listen --forward-to localhost:8787/stripe/webhook
```