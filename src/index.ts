import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import buy from './routes/buy'
import sell from './routes/sell'

const app = new Hono<{ Bindings: CloudflareBindings }>()

app.use(logger())
app.use(cors())

app.use(async (c, next) => {
  const key = c.req.header('cf-connecting-ip') ?? 'unknown'
  const { success } = await c.env.RATE_LIMITER.limit({ key })
  if (!success) return c.json({ error: 'Too many requests' }, 429)
  await next()
})

app.get('/', (c) => c.text('Hello Hono!'))
app.route('/buy', buy)
app.route('/sell', sell)

app.notFound((c) => c.json({ error: 'Not found' }, 404))

app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'Internal server error' }, 500)
})

export default app
