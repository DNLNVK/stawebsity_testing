const sessionCookie = "__Host-biq-session";
const maxProfileBytes = 2 * 1024 * 1024;

function response(body, status = 200, headers = {}) {
  return new Response(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

function json(data, status = 200) {
  return response(JSON.stringify(data), status, { "Content-Type": "application/json" });
}

function loginPage(error = "", status = 200) {
  return response(`<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Přihlášení do BuildIQ Academy</title>
<style>
  :root {
    color-scheme: light;
    --paper:#f7f7f4; --surface:#fff; --ink:#252925; --border:#d6dcd2;
    --iq:#83b833; --primary:#426617; --primary-ink:#fff; --hover:#edf3df;
    --error:#a83138;
    font:16px/1.55 Inter, Arial, system-ui, sans-serif;
  }
  @media (prefers-color-scheme:dark) {
    :root {
      color-scheme:dark;
      --paper:#191e1a; --surface:#242b24; --ink:#f0f3eb; --border:#465245;
      --iq:#a6d25c; --primary:#b5db76; --primary-ink:#202a16; --hover:#36452a;
      --error:#ffc3c3;
    }
  }
  * { box-sizing:border-box; }
  body {
    min-height:100vh; min-height:100svh; margin:0; padding:24px;
    display:grid; place-items:center; background:var(--paper); color:var(--ink);
  }
  main {
    width:min(100%, 400px); padding:clamp(20px, 6vw, 36px);
    background:var(--surface); border:1px solid var(--border); border-radius:5px;
  }
  .wordmark {
    display:flex; align-items:center; gap:8px;
    font-size:30px; font-weight:800; letter-spacing:-.05em; line-height:1;
  }
  .wordmark b { color:var(--iq); }
  h1 { margin:20px 0 24px; font-size:clamp(24px, 7vw, 30px); line-height:1.15; letter-spacing:-.035em; }
  form { display:grid; gap:16px; }
  label { display:grid; gap:6px; font-size:14px; font-weight:650; }
  input, button { min-height:44px; border-radius:5px; font:inherit; }
  input { width:100%; padding:8px 12px; color:var(--ink); background:var(--paper); border:1px solid var(--border); }
  input:hover { border-color:var(--primary); }
  :is(input, button):focus-visible { outline:2px solid var(--primary); outline-offset:3px; }
  button {
    justify-self:center; padding:8px 24px; margin-top:4px;
    border:1px solid var(--primary); background:var(--primary); color:var(--primary-ink);
    font-weight:700; cursor:pointer;
  }
  button:hover { background:var(--hover); color:var(--primary); }
  .login-error {
    margin:0 0 16px; padding:8px 12px; border:1px solid var(--error);
    border-radius:5px; color:var(--error); font-size:14px;
  }
</style>
</head>
<body>
<main>
<div class="wordmark"><svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M2 28l7-4v12l-7 4zm10-13 12-7v28H12z"/><path fill="var(--iq)" d="M26 8l12 7v21H26z"/></svg><span>Build<b>IQ</b></span></div>
<h1>Přihlášení do Academy</h1>
${error ? `<p class="login-error" role="alert">${error}</p>` : ""}
<form method="post" action="/login">
<label>Přihlašovací jméno<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
<label>Heslo<input name="password" type="password" autocomplete="current-password" required></label>
<button>Přihlásit se</button>
</form>
</main>
</body>
</html>`, status, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  });
}

function cookie(value, seconds) {
  return `${sessionCookie}=${value}; Path=/; Max-Age=${seconds}; Secure; HttpOnly; SameSite=Strict`;
}

function authHeaders(env, token) {
  return { apikey: env.AUTH_PUBLIC_KEY, ...(token && { Authorization: `Bearer ${token}` }) };
}

async function signIn(request, env) {
  const values = await request.formData();
  const username = values.get("username");
  const password = values.get("password");
  if (typeof username !== "string" || typeof password !== "string" || password.length > 1024) {
    return loginPage("Zkontroluj přihlašovací údaje.", 400);
  }
  // An unmatched alias never authenticates, even with the owner's valid password.
  const allowed = username.trim().toLowerCase() === env.OWNER_USERNAME.toLowerCase();
  const tokenResponse = await fetch(new URL("/auth/v1/token?grant_type=password", env.AUTH_URL), {
    method: "POST",
    headers: { ...authHeaders(env), "Content-Type": "application/json" },
    body: JSON.stringify({ email: allowed ? env.OWNER_EMAIL : "invalid@example.invalid", password }),
  });
  if (tokenResponse.status === 429) return loginPage("Příliš mnoho pokusů. Zkus to později.", 429);
  if (!allowed || !tokenResponse.ok) return loginPage("Přihlášení se nezdařilo.", 401);
  const session = await tokenResponse.json();
  if (session.user?.id !== env.OWNER_ID || !/^[\w.-]+$/.test(session.access_token || "")) {
    return loginPage("Přihlášení se nezdařilo.", 401);
  }
  return response(null, 303, {
    Location: "/academy/",
    "Set-Cookie": cookie(session.access_token, Math.min(Number(session.expires_in) || 3600, 3600)),
  });
}

async function isOwner(request, env) {
  const token = request.headers.get("Cookie")?.match(/(?:^|;\s*)__Host-biq-session=([\w.-]+)(?=;|$)/)?.[1];
  if (!token) return false;
  const user = await fetch(new URL("/auth/v1/user", env.AUTH_URL), { headers: authHeaders(env, token) });
  return user.ok && (await user.json()).id === env.OWNER_ID;
}

async function saveProgress(request, env) {
  if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) {
    return json({ error: "unsupported_type" }, 415);
  }
  const reader = request.body?.getReader();
  if (!reader) return json({ error: "invalid_progress" }, 400);
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxProfileBytes) {
      await reader.cancel();
      return json({ error: "too_large" }, 413);
    }
    text += decoder.decode(value, { stream: true });
  }
  let payload;
  try {
    payload = JSON.parse(text + decoder.decode());
  } catch {
    return json({ error: "invalid_progress" }, 400);
  }
  const revision = payload?.revision;
  const progress = payload?.progress;
  if (!Number.isSafeInteger(revision) || revision < 0 || !progress ||
      !Array.isArray(progress.history) || !Array.isArray(progress.passed)) {
    return json({ error: "invalid_progress" }, 400);
  }
  const result = await env.PROGRESS.prepare(
    "UPDATE academy_progress SET revision = revision + 1, profile = ? WHERE slot = 1 AND revision = ?"
  ).bind(JSON.stringify(progress), revision).run();
  if (result.meta.changes !== 1) return json({ error: "revision_conflict" }, 409);
  return json({ revision: revision + 1 });
}

async function handle(request, env) {
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method;
  if (url.protocol !== "https:") {
    if (method !== "GET" && method !== "HEAD") return json({ error: "https_required" }, 400);
    url.protocol = "https:";
    return response(null, 308, { Location: url.href });
  }
  if (method !== "GET" && method !== "HEAD" && request.headers.get("Origin") !== url.origin) {
    return json({ error: "invalid_origin" }, 403);
  }
  if (pathname === "/login" && method === "GET") return loginPage();
  if (pathname === "/login" && method === "POST") return signIn(request, env);
  if (pathname === "/logout" && method === "POST") {
    return response(null, 303, { Location: "/login", "Set-Cookie": cookie("", 0) });
  }
  if (!(await isOwner(request, env))) {
    return pathname.startsWith("/api/") ? json({ error: "sign_in_required" }, 401) :
      response(null, 303, { Location: "/login" });
  }
  if (pathname === "/api/progress") {
    if (method === "PUT") return saveProgress(request, env);
    if (method !== "GET") return json({ error: "method_not_allowed" }, 405);
    const row = await env.PROGRESS.prepare("SELECT revision, profile FROM academy_progress WHERE slot = 1").first();
    return json({ revision: row.revision, progress: JSON.parse(row.profile) });
  }
  if (pathname === "/") return response(null, 303, { Location: "/academy/" });
  const asset = await env.ASSETS.fetch(request);
  const headers = new Headers(asset.headers);
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(asset.body, { status: asset.status, headers });
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch {
      return json({ error: "service_unavailable" }, 503);
    }
  },
};
