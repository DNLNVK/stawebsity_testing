const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);

function conflict(field) {
  throw new Error(`progress_conflict:${field}`);
}

function union(left, right) {
  const values = new Map([...left, ...right].map(value => [JSON.stringify(value), value]));
  return [...values.values()];
}

const studyLists = new Set(["passed", "history", "masteredLectures", "lectureResults"]);

function mergeField(base, local, remote, field, prefer) {
  const choose = () => {
    if (prefer === 'local') return local;
    if (prefer === 'remote') return remote;
    return conflict(field);
  };
  if (equal(local, remote)) return local;
  if (equal(base, local)) return remote;
  if (equal(base, remote)) return local;
  if (!studyLists.has(field) || !Array.isArray(base) ||
      !Array.isArray(local) || !Array.isArray(remote)) return choose();
  // A reset or import may remove entries. Never revive them by taking a union.
  if (!base.every(entry => local.some(item => equal(item, entry)) &&
      remote.some(item => equal(item, entry)))) return choose();
  return union(local, remote);
}

export function mergeProgress(base, local, remote, prefer) {
  if (equal(local, remote)) return local;
  if (equal(base, remote)) return local;
  if (equal(base, local)) return remote;
  if (!base || !local || !remote) {
    if (prefer === 'local') return local;
    if (prefer === 'remote') return remote;
    return conflict('profile');
  }
  const fields = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
  return Object.fromEntries([...fields].map(field => [
    field, mergeField(base[field], local[field], remote[field], field, prefer),
  ]));
}

export function createProgressSync(fetcher = fetch) {
  async function request(options) {
    const response = await fetcher("/api/progress", { cache: "no-store", ...options });
    if (response.status === 401) throw new Error("sign_in_required");
    if (response.status === 409) return null;
    if (!response.ok) throw new Error("progress_unavailable");
    return response.json();
  }

  return {
    load: () => request(),
    async save(base, local) {
      let current = base;
      for (let attempt = 0; attempt < 3; attempt++) {
        const progress = mergeProgress(base.progress, local, current.progress);
        if (equal(progress, current.progress)) return current;
        const saved = await request({
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision: current.revision, progress }),
        });
        if (saved) return { revision: saved.revision, progress };
        current = await request();
      }
      throw new Error("progress_busy");
    },
  };
}
