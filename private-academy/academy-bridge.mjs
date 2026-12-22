import { createProgressSync, mergeProgress } from "./progress-sync.mjs";

const storageKey = "buildiq-private-sync:v1";
const fields = [
  "passed", "history", "masteredLectures", "lectureVersions", "lecturePages",
  "lectureConcepts", "lectureResults", "adaptive", "contentMigration",
  "currentContentRevision", "resumeLesson",
];

export function createAcademyBridge({ status, onConflict = () => {}, storage = localStorage, sync = createProgressSync() }) {
  let base;
  let pending;
  let saving = false;

  function persist() {
    try {
      storage.setItem(storageKey, JSON.stringify({ base, pending }));
      return true;
    } catch {
      status("Prohlížeč nemůže uložit změny pro pozdější synchronizaci.");
      return false;
    }
  }

  function report(error) {
    if (error.message.startsWith("progress_conflict:")) {
      onConflict();
      status("Pokrok se mezitím změnil na jiném zařízení. Místní změny zůstávají uložené v tomto prohlížeči.");
    } else if (error.message === "sign_in_required") {
      status("Přihlášení vypršelo. Po novém přihlášení se uložené změny zkusí odeslat.");
    } else {
      status("Synchronizace není dostupná. Pokrok zůstává v tomto prohlížeči.");
    }
  }

  async function flush() {
    if (!base || !pending || saving) return;
    saving = true;
    try {
      while (pending) {
        const sent = pending;
        const saved = await sync.save(base, sent);
        base = saved;
        pending = pending === sent ? null : mergeProgress(sent, pending, saved.progress);
        if (!persist()) return;
      }
      status("Pokrok je synchronizovaný.");
    } catch (error) {
      report(error);
    } finally {
      saving = false;
    }
  }

  function select(profile) {
    return Object.fromEntries(fields.filter(field => Object.hasOwn(profile, field))
      .map(field => [field, structuredClone(profile[field])]));
  }

  return {
    async restore(localProfile, validate) {
      try {
        const cache = JSON.parse(storage.getItem(storageKey) || "null");
        base = cache?.base;
        pending = cache?.pending;
        const remote = await sync.load();
        if (pending && !base) {
          if (remote.progress) throw new Error("progress_conflict:profile");
          base = remote;
          persist();
          const profile = validate({ ...localProfile, ...structuredClone(pending) });
          void flush();
          return profile;
        }
        if (pending && base) {
          const merged = mergeProgress(base.progress, pending, remote.progress);
          validate({ ...localProfile, ...structuredClone(merged) });
          base = remote;
          pending = merged;
          persist();
          void flush();
          return { ...localProfile, ...structuredClone(merged) };
        }
        const profile = validate({ ...localProfile, ...structuredClone(remote.progress) });
        base = remote;
        persist();
        status("Pokrok je synchronizovaný.");
        return profile;
      } catch (error) {
        report(error);
        return localProfile;
      }
    },
    queue(profile) {
      pending = select(profile);
      persist();
      void flush();
    },
    flush,
    async resolveConflict(prefer, apply) {
      if (!pending || saving || !["local", "remote"].includes(prefer)) return false;
      saving = true;
      const snapshot = pending;
      try {
        const remote = await sync.load();
        const progress = mergeProgress(base?.progress, snapshot, remote.progress, prefer);
        if (pending !== snapshot) throw new Error("progress_conflict:profile");
        const saved = await sync.save(remote, progress);
        if (pending !== snapshot) throw new Error("progress_conflict:profile");
        if (!apply(saved.progress)) throw new Error("progress_unavailable");
        base = saved;
        pending = null;
        return persist();
      } catch (error) {
        report(error);
        return false;
      } finally {
        saving = false;
      }
    },
  };
}

export function startAcademyBridge() {
  const panel = document.createElement("aside");
  panel.className = "academy-account";
  panel.setAttribute("aria-label", "Soukromý účet");
  const status = document.createElement("span");
  status.className = "academy-account-status";
  status.setAttribute("role", "status");
  const form = document.createElement("form");
  form.action = "/logout";
  form.method = "post";
  const logout = document.createElement("button");
  logout.textContent = "Odhlásit se";
  form.append(logout);
  const choices = document.createElement("div");
  choices.className = "academy-account-choices";
  choices.hidden = true;
  panel.append(status, form, choices);
  document.querySelector(".mast").before(panel);
  const bridge = createAcademyBridge({
    status: message => { status.textContent = message; },
    onConflict: () => { choices.hidden = false; },
  });
  for (const [prefer, label] of [
    ["local", "Při rozdílu použít pokrok z tohoto zařízení"],
    ["remote", "Při rozdílu použít pokrok z účtu"],
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.onclick = async () => {
      for (const control of choices.children) control.disabled = true;
      const resolved = await bridge.resolveConflict(prefer, progress => {
        try {
          const key = "buildiq-testing-academy:tp00-profile";
          const local = JSON.parse(localStorage.getItem(key) || "{}");
          localStorage.setItem(key, JSON.stringify({ ...local, ...progress }));
          return true;
        } catch {
          return false;
        }
      });
      if (resolved) location.reload();
      else for (const control of choices.children) control.disabled = false;
    };
    choices.append(button);
  }
  window.addEventListener("online", bridge.flush);
  return bridge;
}
