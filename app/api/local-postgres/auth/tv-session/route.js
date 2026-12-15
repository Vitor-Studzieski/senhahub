import { renewLocalTvSession } from "../../../../../server/auth/local-auth.js";
import { authenticateLocalRequest, hasValidCsrf, setAuthCookies } from "../../../../../server/auth/local-http-auth.js";
import { disabledResponse, isLocalPostgresEnabled } from "../../../../../server/platform/local-route-helpers.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  if (!isLocalPostgresEnabled()) return disabledResponse();

  const { session, sessionToken } = await authenticateLocalRequest(request);
  if (!session) return Response.json({ error: "Sessão não encontrada." }, { status: 401 });
  if (!session.persistentTvSession || !hasValidCsrf(request, session)) {
    return Response.json({ error: "Renovação da sessão de TV não autorizada." }, { status: 403 });
  }

  const expiresAt = await renewLocalTvSession(sessionToken);
  if (!expiresAt) return Response.json({ error: "Sessão não encontrada." }, { status: 401 });

  const headers = new Headers({ "cache-control": "no-store" });
  const maxAge = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
  setAuthCookies(request, headers, { sessionToken, csrfToken: session.csrfToken, maxAge });
  return Response.json({ expiresAt }, { headers });
}
