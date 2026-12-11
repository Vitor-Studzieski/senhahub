const assert = require("node:assert/strict");
const test = require("node:test");
const { TV_SESSION_TTL_SECONDS, canUsePersistentTvSession, tvLoginPath } = require("../server/auth/tv-session");

test("a sessão persistente da TV renova após 12 horas e respeita CSRF e revogação", async (t) => {
  process.env.SUPABASE_URL = "https://supabase.example.invalid";
  process.env.SUPABASE_ANON_KEY = "test-anon-key";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";
  process.env.AUTH_SECRET = "segredo-exclusivo-do-teste-da-sessao-tv";
  t.mock.timers.enable({ apis: ["Date"], now: new Date() });

  const tv = { id: "a1c76a90-e150-42cc-96ad-ef30ba135901", email: "tv@example.invalid", role: "customer" };
  const manager = { id: "a1c76a90-e150-42cc-96ad-ef30ba135902", email: "gerente@example.invalid", role: "manager" };
  const pitchday = { id: "a1c76a90-e150-42cc-96ad-ef30ba135903", email: "pitchday@superpompeia.com", role: "tablet" };
  const users = [tv, manager, pitchday];
  let tvAccessMode = "tv";
  const sessions = new Map();
  const sessionUpdates = [];
  t.mock.method(globalThis, "fetch", async (address, options) => {
    const url = new URL(address);
    assert.equal(url.hostname, "supabase.example.invalid");
    switch (url.pathname) {
      case "/rest/v1/rpc/acquire_maintenance_lease":
        return Response.json(false);
      case "/rest/v1/login_attempts":
        return Response.json([]);
      case "/auth/v1/token": {
        const user = users.find((profile) => profile.email === JSON.parse(options.body).email);
        return Response.json({ user: { ...user, app_metadata: user === tv ? { access_mode: tvAccessMode } : {} } });
      }
      case `/auth/v1/admin/users/${tv.id}`:
        return Response.json({ ...tv, app_metadata: { access_mode: tvAccessMode } });
      case `/auth/v1/admin/users/${pitchday.id}`:
        return Response.json(pitchday);
      case "/rest/v1/profiles": {
        const user = users.find((profile) => url.searchParams.get("id") === `eq.${profile.id}`);
        return Response.json([{ ...user, status: "active" }]);
      }
      case "/rest/v1/profile_sector_permissions":
      case "/rest/v1/tv_media":
        return Response.json([]);
      case "/rest/v1/app_sessions": {
        if (options.method === "POST") {
          const session = JSON.parse(options.body);
          sessions.set(session.id, session);
          return Response.json([session]);
        }
        const session = sessions.get(url.searchParams.get("id").slice(3));
        if (!session || session.revoked_at || Date.parse(session.expires_at) <= Date.now()) return Response.json([]);
        if (options.method === "PATCH") {
          const changes = JSON.parse(options.body);
          if (changes.revoked_at) {
            session.revoked_at = changes.revoked_at;
            return new Response(null, { status: 204 });
          }
          sessionUpdates.push(session.id);
          assert.equal(url.searchParams.get("user_id"), `eq.${session.user_id}`);
          assert.equal(url.searchParams.get("revoked_at"), "is.null");
          assert.ok(url.searchParams.getAll("expires_at").every((filter) => /^(gt|lt)\./.test(filter)));
          Object.assign(session, changes);
        }
        return Response.json([session]);
      }
      default:
        assert.fail(`Requisição inesperada: ${url.pathname}`);
    }
  });

  const { handleRequest } = require("../server/integrations/supabase-runtime");
  const handle = (path, init) => handleRequest(new Request(`https://senhahub.example.invalid${path}`, init));
  async function login(email, rememberTv) {
    const response = await handle("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password: "senha-de-teste", rememberTv })
    });
    assert.equal(response.status, 200);
    const cookies = response.headers.getSetCookie();
    return { authCookie: cookies[0], cookie: cookies.map((value) => value.split(";", 1)[0]).join("; "), ...(await response.json()) };
  }
  const renew = (login, csrf = login.csrfToken) => handle("/api/auth/tv-session", {
    method: "POST",
    headers: { cookie: login.cookie, "x-csrf-token": csrf }
  });

  const ordinaryTv = await login(tv.email, false);
  assert.match(ordinaryTv.authCookie, /HttpOnly; SameSite=Strict; Path=\/; Max-Age=43200/);
  assert.equal((await renew(ordinaryTv)).status, 403);
  const managerLogin = await login(manager.email, true);
  assert.match(managerLogin.authCookie, /Max-Age=43200/);
  assert.equal((await renew(managerLogin)).status, 403);

  const persistentTv = await login(tv.email, true);
  assert.match(persistentTv.authCookie, /HttpOnly; SameSite=Lax/);
  assert.ok(persistentTv.authCookie.includes(`Max-Age=${TV_SESSION_TTL_SECONDS}`));
  t.mock.timers.tick(13 * 60 * 60 * 1000);
  assert.equal((await renew(persistentTv, "csrf-incorreto")).status, 403);
  assert.equal(sessionUpdates.length, 0);

  const renewed = await renew(persistentTv);
  assert.equal(renewed.status, 200);
  const { expiresAt } = await renewed.json();
  assert.equal(Date.parse(expiresAt), Date.now() + TV_SESSION_TTL_SECONDS * 1000);
  assert.equal(sessionUpdates.length, 1);
  sessions.get(sessionUpdates[0]).revoked_at = new Date().toISOString();
  assert.equal((await renew(persistentTv)).status, 401);

  const pitchdayTv = await login(pitchday.email, true);
  assert.match(pitchdayTv.authCookie, /HttpOnly; SameSite=Lax/);
  assert.equal((await renew(pitchdayTv)).status, 200);

  const changedAccess = await login(tv.email, true);
  tvAccessMode = null;
  assert.equal((await renew(changedAccess)).status, 401);
  assert.ok([...sessions.values()].findLast((session) => session.user_id === tv.id).revoked_at);
});

test("somente contas de TV e a conta dedicada do Pitchday podem manter a sessão da TV", () => {
  assert.equal(canUsePersistentTvSession({ role: "tv" }), true);
  assert.equal(canUsePersistentTvSession({ role: "tablet", email: "pitchday@superpompeia.com" }), true);
  assert.equal(canUsePersistentTvSession({ role: "tablet", email: "outro@example.test" }), false);
  for (const role of ["customer", "attendant", "manager", "admin", "marketing"]) {
    assert.equal(canUsePersistentTvSession({ role, email: "pitchday@superpompeia.com" }), false, role);
  }
});

test("o login preserva a rota TV nos formatos usados pelos aplicativos", () => {
  for (const path of [
    "/tv/acougue",
    "/tv/acougue?display=tv",
    "/tv/acougue?webos=1",
    "/tv/pitchday?display=tv"
  ]) {
    const url = new URL(path, "https://senhahub.example.test");
    assert.equal(tvLoginPath(url.pathname, url), path);
  }
  const unrelated = new URL("https://senhahub.example.test/admin?display=tv");
  assert.equal(tvLoginPath(unrelated.pathname, unrelated), "/admin");
});
