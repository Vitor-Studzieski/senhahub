import { authenticateLocalRequest } from "../../../../../server/auth/local-http-auth.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  if (process.env.DATA_BACKEND !== "local-postgres" || process.env.LOCAL_POSTGRES_ROUTES_ENABLED !== "1") {
    return Response.json({ error: "Rota PostgreSQL local desativada." }, { status: 404 });
  }

  const { session } = await authenticateLocalRequest(request);
  if (!session) return Response.json({ error: "Sessão não encontrada." }, { status: 401 });

  return Response.json({
    user: session.user,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
    persistentTvSession: session.persistentTvSession
  }, {
    headers: { "cache-control": "no-store" }
  });
}
