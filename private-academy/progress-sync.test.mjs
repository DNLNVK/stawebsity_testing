import test from "node:test";
import assert from "node:assert/strict";
import { createProgressSync, mergeProgress } from "./progress-sync.mjs";

test("merges independent test records and refuses conflicting edits to the same settings", () => {
  const base = { history: [], lecturePages: {} };
  const local = { history: [{ score: 90 }], lecturePages: { 0: 1 } };
  const remote = { history: [{ score: 80 }], lecturePages: {} };
  assert.deepEqual(mergeProgress(base, local, remote), {
    history: [{ score: 90 }, { score: 80 }], lecturePages: { 0: 1 },
  });
  assert.throws(() => mergeProgress(base, local, { ...remote, lecturePages: { 0: 2 } }),
    /progress_conflict:lecturePages/);
});

test("retries from the latest revision and keeps both records", async () => {
  const base = { revision: 1, progress: { history: [] } };
  const local = { history: [{ score: 90 }] };
  const remote = { revision: 2, progress: { history: [{ score: 80 }] } };
  const sync = createProgressSync(async (url, options) => {
    assert.equal(url, "/api/progress");
    if (!options.method) return Response.json(remote);
    const sent = JSON.parse(options.body);
    if (sent.revision === 1) return new Response(null, { status: 409 });
    assert.equal(sent.revision, 2);
    assert.deepEqual(sent.progress.history, [{ score: 90 }, { score: 80 }]);
    return Response.json({ revision: 3 });
  });
  assert.equal((await sync.save(base, local)).revision, 3);
});

test("leaves independently changed adaptive statistics for explicit resolution", () => {
  const base = { adaptive: { days: {} } };
  assert.throws(() => mergeProgress(base, { adaptive: { days: { a: 1 } } },
    { adaptive: { days: { b: 1 } } }), /progress_conflict:adaptive/);
});
