import { Hono } from "hono";
import { zValidator } from '@hono/zod-validator'
import { buySchema } from "../schema";
import { embed } from "ai";

const buy = new Hono<{ Bindings: CloudflareBindings }>()

buy.post('/', zValidator('json', buySchema), async (c) => {
  const { content, email, phone } = c.req.valid('json')

  const { embedding } = await embed({
    model: 'cohere/embed-v5.0-fast',
    value: content,
    dimensions: 1536,
    providerOptions: { cohere:  { inputType: 'search_document' } }
  })

  const { meta } = await c.env.DB
    .prepare('INSERT INTO buy (content, email, phone) VALUES (?, ?, ?)')
    .bind(content, email, phone)
    .run()

  await c.env.VECTORIZE.upsert([{ 
    id: String(meta.last_row_id), 
    values: embedding 
  }])

  return c.json({ id: meta.last_row_id }, 201)
})

export default buy