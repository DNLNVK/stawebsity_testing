import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(process.argv[2] || join(here, ".."));
const site = join(here, "site");
const source = join(root, "academy");
const target = join(site, "academy");

function replaceOnce(sourceText, before, after) {
  const parts = sourceText.split(before);
  if (parts.length !== 2) throw new Error("Academy changed. Check integration point: " + before);
  return parts.join(after);
}

let app = await readFile(join(source, "app.js"), "utf8");
app = replaceOnce(app, "const $=id", "let privateProgressBridge;\nconst $=id");
app = replaceOnce(app, "profile=loadProfile();", `profile=loadProfile();
 try {
  privateProgressBridge = (await import("./academy-bridge.mjs")).startAcademyBridge();
  profile = await privateProgressBridge.restore(profile, validateProfile);
 } catch (error) {
  console.warn("Synchronizaci pokroku nelze spustit", error);
 }`);
app = replaceOnce(app, "academyRefreshProgress();return ok", "academyRefreshProgress();privateProgressBridge?.queue(profile);return ok");
app = replaceOnce(app, "lectureOpen(i,readProgress()[i]||0)};for(let [id,name]", `const resume = profile.resumeLesson;
 const savedIndex = resume ? lectureData.findIndex(chapter => chapter.code===resume.code) : -1;
 if(savedIndex>=0 && chapterUnlocked(savedIndex)) lectureOpen(savedIndex,resume.block);
 else lectureOpen(i,readProgress()[i]||0)
 };for(let [id,name]`);
let learning = await readFile(join(source, "learning.js"), "utf8");
learning = replaceOnce(learning, "profile.lecturePages={...readProgress(),[i]:p};save();",
  "profile.lecturePages={...readProgress(),[i]:p};profile.resumeLesson={code:l.code,block:p};save();");
await mkdir(target, { recursive: true });
await cp(source, target, { recursive: true });
await cp(join(root, "assets"), join(site, "assets"), { recursive: true });
await cp(join(root, "design.css"), join(site, "design.css"));
for (const name of ["academy-bridge.mjs", "progress-sync.mjs"]) await cp(join(here, name), join(target, name));
await writeFile(join(target, "app.js"), app);
await writeFile(join(target, "learning.js"), learning);
