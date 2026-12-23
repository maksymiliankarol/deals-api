import { bindings, defineConfig, triggers } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "deals-api",
		compatibilityDate: "2026-12-17",
		entrypoint,
		observability: {
			enabled: true,
			logs: { enabled: true },
			traces: { enabled: true, headSamplingRate: 0.05 },
			issues: { enabled: true },
		},
		domains: ["deals-api.metalogrom.com"],
		env: {
			STRIPE_SECRET_KEY: bindings.secret(),
			STRIPE_WEBHOOK_SECRET: bindings.secret(),
			AI_GATEWAY_API_KEY: bindings.secret(),
			ADMIN_KEY: bindings.secret(),
			DB: bindings.d1({ id: "0592f2aa-d41c-4e4f-89fb-bce2f318c245" }),
			VECTORIZE_BUY: bindings.vectorize({ name: "deals-api-buy" }),
			VECTORIZE_COMPANIES: bindings.vectorize({ name: "deals-api-companies" }),
			RATE_LIMITER: bindings.rateLimit({
				namespace: "1001",
				simple: { limit: 100, period: 60 },
			}),
			STRICT_RATE_LIMITER: bindings.rateLimit({
				namespace: "1002",
				simple: { limit: 5, period: 60 },
			}),
		},
		triggers: [triggers.scheduled({ schedule: "0 3 * * *" })], // daily, 03:00 UTC
	},
});
