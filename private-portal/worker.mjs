const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

export default {
  async fetch(request, env, ctx) {
    // Use only the identity supplied by the Cloudflare runtime.
    if (!env.PORTAL_ACCESS_AUD || ctx.access?.aud !== env.PORTAL_ACCESS_AUD) {
      return new Response("Přístup odepřen.", { status: 403, headers });
    }
    const identity = await ctx.access.getIdentity();
    const owner = env.PORTAL_OWNER_EMAIL?.trim().toLowerCase();
    if (!owner || identity?.email?.toLowerCase() !== owner) {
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
