// Deletes unsold listings older than 8 days, along with their vectors.
export async function cleanup(env: Env) {
	for (;;) {
		const { results } = await env.DB.prepare(
			`SELECT id FROM buy WHERE created_at <= datetime('now', '-8 days') LIMIT 100`,
		).all<{ id: number }>();
		if (!results.length) {
			return;
		}

		const ids = results.map((r) => r.id);
		// Vectors first: if this fails, the rows remain and the next run retries.
		await env.VECTORIZE_BUY.deleteByIds(ids.map(String));
		await env.DB.prepare(`DELETE FROM buy WHERE id IN (${ids.map(() => "?").join(",")})`)
			.bind(...ids)
			.run();
	}
}
