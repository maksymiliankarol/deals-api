import { Hono } from "hono";
import buy from "./buy";
import sell from "./sell";
import unlock from "./unlock";
import payment from "./payment";

const publicRoutes = new Hono<{ Bindings: Env }>();

publicRoutes.on("POST", ["/buy", "/sell"], async (c, next) => {
	const ip = c.req.header("cf-connecting-ip") ?? "unknown";
	const { success } = await c.env.STRICT_RATE_LIMITER.limit({ key: `${c.req.path}:${ip}` });
	if (!success) {
		return c.json({ error: "Too many requests" }, 429);
	}
	await next();
});

publicRoutes.get("/", (c) => c.text("Metalogrom Deals API"));
publicRoutes.get("/cli", (c) =>
	c.redirect(
		"https://github.com/maksymiliankarol/deals-cli/releases/latest/download/install.sh",
		302,
	),
);

publicRoutes.route("/buy", buy);
publicRoutes.route("/sell", sell);
publicRoutes.route("/unlock", unlock);
publicRoutes.route("/payment", payment);

export default publicRoutes;
