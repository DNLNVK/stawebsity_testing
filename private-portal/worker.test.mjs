import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "./worker.mjs";

test("portal, calculator modules and assets require the owner's Access identity", async () => {
  let assetCalls = 0;
  const env = {
    PORTAL_ACCESS_AUD: "portal-audience",
    PORTAL_OWNER_EMAIL: "owner@example.test",
    ASSETS: { fetch() { assetCalls++; return new Response("protected"); } },
  };
  const access = (aud, email) => ({ access: { aud, getIdentity: async () => ({ email }) } });
  const owner = access("portal-audience", "owner@example.test");
  for (const path of ["/", "/kalkulacky/", "/kalkulacky/calculator.mjs", "/assets/stawebsity-logo-primary.svg"]) {
    const request = new Request("https://portal.example.test" + path);
    for (const ctx of [{}, access("wrong", "owner@example.test"), access("portal-audience", "other@example.test")]) {
      assert.equal((await worker.fetch(request, env, ctx)).status, 403);
    }
    assert.equal((await worker.fetch(request, { ...env, PORTAL_OWNER_EMAIL: "" }, owner)).status, 403);
    const response = await worker.fetch(request, env, owner);
    assert.equal(await response.text(), "protected");
    assert.equal(response.headers.get("cache-control"), "private, no-store");
  }
  assert.equal((await worker.fetch(new Request("https://portal.example.test/", { method: "POST" }), env, owner)).status, 405);
  assert.equal(assetCalls, 4);
});
