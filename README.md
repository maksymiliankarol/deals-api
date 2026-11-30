# Deals Api

## Migrations

Local dev

```bash
pnpm wrangler d1 migrations apply deals-db --local
```

On the server

```bash
pnpm wrangler d1 migrations apply deals-db --remote
```

## AI 

Vectorize db

```bash 
pnpm create cloudflare@latest vectorize-tutorial
```

Example of usage with ai

```
import { generateText } from 'ai';

const result = await embed({
  model: 'cohere/embed-v5.0-fast',
  value: 'Sunny day at the beach',
})

console.log(text);
```

Models

Embed: `cohere/embed-v5.0-fast`
Rerank: `cohere/rerank-v5-fast`

