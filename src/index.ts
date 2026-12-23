import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { cors } from "hono/cors";
import { WEB_ORIGINS } from "./lib/origins";
import { cleanup } from "./lib/cleanup";
import adminRoutes from "./routes/admin";
import publicRoutes from "./routes/public";

const app = new Hono<{ Bindings: Env }>();

app.use(cors({ origin: WEB_ORIGINS }));
app.use(async (c, next) => {
	const key = c.req.header("cf-connecting-ip") ?? "unknown";
	const { success } = await c.env.RATE_LIMITER.limit({ key });
	if (!success) {
		return c.json({ error: "Too many requests" }, 429);
	}
	await next();
});

app.route("/", publicRoutes);
app.route("/admin", adminRoutes);

app.notFound((c) => c.json({ error: "Not found" }, 404));

app.onError((err, c) => {
	if (err instanceof HTTPException) {
		return err.getResponse();
	}
	console.error(err);
	return c.json({ error: "Internal server error" }, 500);
});

export default Object.assign(app, {
	scheduled: (_: unknown, env: Env) => cleanup(env),
});
