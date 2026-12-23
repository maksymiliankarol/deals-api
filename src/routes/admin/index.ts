import { Hono } from "hono";
import { bearerAuth } from "hono/bearer-auth";
import companies from "./companies";
import search from "./search";

const admin = new Hono<{ Bindings: Env }>();

admin.use((c, next) => bearerAuth<{ Bindings: Env }>({ token: c.env.ADMIN_KEY })(c, next));
admin.route("/companies", companies);
admin.route("/search", search);

export default admin;
