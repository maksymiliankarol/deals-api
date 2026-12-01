import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { embed } from "ai";
import { buySchema } from "../schema";

const buy = new Hono<{ Bindings: CloudflareBindings }>();

buy.post('/', zValidator('json', buySchema), async (c) => {
  const { content, email, phone } = c.req.valid('json')

  const { embedding } = await embed({
    model: 'cohere/embed-v5.0-fast',
    value: content,
    dimensions: 1536,
    providerOptions: { cohere: { inputType: 'search_document' } },
  })

  const { meta } = await c.env.DB
    .prepare('INSERT INTO buy (content, email, phone) VALUES (?, ?, ?)')
    .bind(content, email, phone)
    .run()

  const id = meta.last_row_id

  try {
    await c.env.VECTORIZE.upsert([{ id: String(id), values: embedding }])
  } catch (err) {
    await c.env.DB.prepare('DELETE FROM buy WHERE id = ?').bind(id).run()
    throw err
  }

  return c.json({ id }, 201)
})

export default buy;