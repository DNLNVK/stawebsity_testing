import { createRemoteJWKSet, jwtVerify } from "jose";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

let keySource;

async function isOwner(request, env) {
  const issuer = env.PORTAL_ACCESS_ISSUER?.trim();
  const audience = env.PORTAL_ACCESS_AUD?.trim();
  const owner = env.PORTAL_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!audience || !owner || !token || !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer || "")) {
    return false;
  }

  if (keySource?.issuer !== issuer) {
    const url = new URL("/cdn-cgi/access/certs", issuer);
    keySource = { issuer, keys: createRemoteJWKSet(url) };
  }

  const { keys } = keySource;
  try {
    const { payload } = await jwtVerify(token, async (header, jws) => {
      if (typeof header.kid !== "string" || !header.kid) throw new Error("Missing signing key ID");
      return keys(header, jws);
    }, {
      algorithms: ["RS256"],
      issuer,
      audience,
      requiredClaims: ["exp", "nbf"],
    });
    return payload.type === "app" && typeof payload.email === "string" && payload.email.toLowerCase() === owner;
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    if (!await isOwner(request, env)) {
      return new Response("Přístup odepřen.", { status: 403, headers });
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      return new Response(null, { status: 405, headers: { ...headers, Allow: "GET, HEAD" } });
    }
    const asset = await env.ASSETS.fetch(request);
    const responseHeaders = new Headers(asset.headers);
    for (const [name, value] of Object.entries(headers)) responseHeaders.set(name, value);
    return new Response(asset.body, { status: asset.status, headers: responseHeaders });
  },
};
