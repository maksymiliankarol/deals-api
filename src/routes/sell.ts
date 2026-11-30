import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { embed, rerank } from 'ai'
import { sellSchema } from '../schema'

const sell = new Hono<{ Bindings: CloudflareBindings }>()

sell.post('/', zValidator('json', sellSchema), async (c) => {
  const { content } = c.req.valid('json')

  const { embedding } = await embed({
    model: 'cohere/embed-v5.0-fast',
    value: content,
    dimensions: 1536,
    providerOptions: { cohere: { inputType: 'search_query' } },
  })

  const { matches } = await c.env.VECTORIZE.query(embedding, { topK: 20 })
  if (!matches.length) return c.json([])

  const { results } = await c.env.DB
    .prepare(
      `SELECT id, content, created_at FROM buy WHERE id IN (${matches.map(() => '?').join(',')})`,
    )
    .bind(...matches.map((m) => Number(m.id)))
    .all<{ id: number; content: string; created_at: string }>()

  const { ranking } = await rerank({
    model: 'cohere/rerank-v5-fast',
    query: content,
    documents: results.map((r) => r.content),
  })

  return c.json(
    ranking.map((r) => ({ ...results[r.originalIndex], score: r.score })),
  )
})

export default sell