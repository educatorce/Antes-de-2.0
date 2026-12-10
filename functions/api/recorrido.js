const runIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function onRequestPost({ request, env }) {
  const origin = new URL(request.url).origin;
  if (request.headers.get('Origin') !== origin) return new Response(null, { status: 403 });
  if (!env.RECORRIDO_DB) return new Response(null, { status: 503 });

  const payload = await request.json().catch(() => null);
  const { runId, event } = payload ?? {};
  if (typeof runId !== 'string' || !runIdPattern.test(runId) || (event !== 'start' && event !== 'complete')) {
    return new Response(null, { status: 400 });
  }

  // Llegar a los créditos también confirma el inicio si esa solicitud se perdió.
  await env.RECORRIDO_DB.prepare(`
    INSERT INTO walkthrough_runs (run_id, started_at, completed_at)
    VALUES (?1, unixepoch(), CASE WHEN ?2 = 1 THEN unixepoch() END)
    ON CONFLICT (run_id) DO UPDATE SET completed_at = excluded.completed_at
    WHERE walkthrough_runs.completed_at IS NULL AND excluded.completed_at IS NOT NULL
  `).bind(runId, Number(event === 'complete')).run();

  return new Response(null, { status: 204 });
}
