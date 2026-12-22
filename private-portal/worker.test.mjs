import assert from "node:assert/strict";
import { test } from "node:test";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import worker from "./worker.mjs";

const issuer = "https://portal-team.cloudflareaccess.com";
const email = "owner@example.test";
const audience = "portal-audience";

test("Static Assets authorization verifies signed Access application tokens without ctx.access", async t => {
  const trusted = await generateKeyPair("RS256");
  const other = await generateKeyPair("RS256");
  const trustedJwk = { ...await exportJWK(trusted.publicKey), kid: "current", alg: "RS256", use: "sig" };
  const certRequests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    certRequests.push(String(url));
    assert.equal(options.redirect, "manual");
    return Response.json({ keys: [trustedJwk] });
  });

  let assetCalls = 0;
  const env = {
    PORTAL_ACCESS_ISSUER: issuer,
    PORTAL_ACCESS_AUD: audience,
    PORTAL_OWNER_EMAIL: email,
    ASSETS: { fetch() { assetCalls++; return new Response("protected"); } },
  };
  const now = Math.floor(Date.now() / 1000);
  const sign = (claims = {}, key = trusted.privateKey, header = {}) =>
    new SignJWT({ iss: issuer, aud: [audience], email, type: "app", nbf: now - 60, exp: now + 60, ...claims })
      .setProtectedHeader({ alg: "RS256", kid: "current", ...header }).sign(key);
  const request = (path, token, method = "GET", config = env) => worker.fetch(
    new Request("https://portal.example.test" + path, { method, headers: {
      "Cf-Access-Authenticated-User-Email": email,
      ...(token ? { "Cf-Access-Jwt-Assertion": token } : {}),
    } }), config, {},
  );

  const denied = [undefined, "invalid", await sign({}, other.privateKey),
    await sign({ email: "other@example.test" }), await sign({ type: "org" }), await sign({ email: undefined }),
    await sign({ iss: "https://other.cloudflareaccess.com" }), await sign({ aud: ["other"] }),
    await sign({ exp: now - 1 }), await sign({ nbf: now + 60 }), await sign({ exp: undefined }), await sign({ nbf: undefined }),
    await sign({}, trusted.privateKey, { kid: undefined }), await sign({}, trusted.privateKey, { kid: "unknown" })];

  const valid = await sign();
  const paths = ["/", "/kalkulacky/", "/kalkulacky/calculator.mjs", "/design.css", "/assets/stawebsity-logo-primary.svg"];
  for (const path of paths) {
    for (const token of denied) assert.equal((await request(path, token)).status, 403);
    for (const key of ["PORTAL_ACCESS_ISSUER", "PORTAL_ACCESS_AUD", "PORTAL_OWNER_EMAIL"]) {
      assert.equal((await request(path, valid, "GET", { ...env, [key]: "" })).status, 403);
    }
    const response = await request(path, valid);
    assert.equal(await response.text(), "protected");
    assert.equal(response.headers.get("cache-control"), "private, no-store");
  }
  assert.equal((await request("/", valid, "HEAD")).status, 200);
  assert.equal((await request("/", valid, "POST")).status, 405);
  assert.equal(assetCalls, paths.length + 1);
  assert.deepEqual(certRequests, [issuer + "/cdn-cgi/access/certs"]);

  const rotatedJwk = { ...await exportJWK(other.publicKey), kid: "rotated", alg: "RS256", use: "sig" };
  const time = Date.now();
  const clock = t.mock.method(Date, "now", () => time + 31_000);
  globalThis.fetch.mock.mockImplementation(async url => {
    certRequests.push(String(url));
    return Response.json({ keys: [trustedJwk, rotatedJwk] });
  });
  assert.equal((await request("/", await sign({}, other.privateKey, { kid: "rotated" }))).status, 200);
  assert.deepEqual(certRequests, Array(2).fill(issuer + "/cdn-cgi/access/certs"));
  clock.mock.restore();

  const unavailable = "https://unavailable.cloudflareaccess.com";
  globalThis.fetch.mock.mockImplementation(async url => {
    certRequests.push(String(url));
    throw new Error("JWKS unavailable");
  });
  const config = { ...env, PORTAL_ACCESS_ISSUER: unavailable };
  assert.equal((await request("/", await sign({ iss: unavailable }), "GET", config)).status, 403);
  assert.equal(certRequests.at(-1), unavailable + "/cdn-cgi/access/certs");
  assert.equal(assetCalls, paths.length + 2);
});
