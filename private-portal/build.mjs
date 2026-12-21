import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";

const source = new URL("../", import.meta.url);
const site = new URL("./site/", import.meta.url);
const brand = new URL("./brand/", import.meta.url);
// Keep Academy on the existing test origin so its session and local storage travel with the link.
const academy = "https://buildiq-testing.daniel-novak-97.workers.dev/academy/";
const oldLaw = "https://dnlnvk.github.io/ckait-tp00/legislativa/index.html";

function replaceRequired(text, pattern, replacement) {
  const transformed = text.replace(pattern, replacement);
  if (transformed === text) throw new Error(`Missing expected portal source: ${pattern}`);
  return transformed;
}

function logo(prefix, alt) {
  return `<img class="portal-logo portal-logo-light" src="${prefix}assets/stawebsity-logo-primary.svg" alt="${alt}"><img class="portal-logo portal-logo-dark" src="${prefix}assets/stawebsity-logo-dark.svg" alt="${alt}">`;
}

function html(text, prefix) {
  text = replaceRequired(text, /<svg class="mark"[^]*?<\/svg><span>Build<b>IQ<\/b><\/span>/, logo(prefix, ""));
  text = replaceRequired(text, /(?:\.\.\/)?academy\/index\.html/g, academy);
  text = replaceRequired(text, new RegExp(`<a([^>]*) href="${RegExp.escape(oldLaw)}"([^>]*)>(.*?)<\\/a>`, "g"), '<span$1$2 aria-disabled="true">$3</span>');
  if (!prefix) {
    text = replaceRequired(text, '<h1 class="hero-title">Build<b>IQ</b></h1>', `<h1 class="hero-title">${logo(prefix, "staWEBsity")}</h1>`);
    text = replaceRequired(text, "Legislativní centrum · hlavní aplikace", "V tomto náhledu nedostupné");
  }
  return text.replaceAll("BuildIQ", "staWEBsity");
}

await rm(site, { recursive: true, force: true });
await Promise.all(["assets/", "kalkulacky/"].map(path => mkdir(new URL(path, site), { recursive: true })));
const calculatorFiles = (await readdir(new URL("kalkulacky/", source)))
  .filter(name => /\.(css|mjs)$/.test(name) && !name.endsWith(".test.mjs"));

const sourceAssets = [
  "buildiq-sketch.webp", "icon-academy.png", "icon-calculator.png", "icon-law.png",
  "icon-library.png", "mode-area.svg", "mode-earth.svg", "mode-volume.svg",
];
const copies = ["portal.js", ...sourceAssets.map(name => `assets/${name}`)];
await Promise.all(copies.map(path => copyFile(new URL(path, source), new URL(path, site))));
await Promise.all(["primary", "dark"].map(variant => {
  const name = `stawebsity-logo-${variant}.svg`;
  return copyFile(new URL(name, brand), new URL(`assets/${name}`, site));
}));

const write = (name, value) => writeFile(new URL(name, site), value);
const read = name => readFile(new URL(name, source), "utf8");
await write("index.html", html(await read("index.html"), ""));
await write("kalkulacky/index.html", html(await read("kalkulacky/index.html"), "../"));
await write("design.css", (await read("design.css")) + `
.portal-logo{display:block;width:180px;height:auto}
.portal-logo-dark,.dark .portal-logo-light{display:none}
.dark .portal-logo-dark{display:block}
.hero-title .portal-logo{width:min(100%,360px)}
`);

for (const name of calculatorFiles) {
  const path = `kalkulacky/${name}`;
  let content = await read(path);
  if (name === "calculator.mjs") {
    content = replaceRequired(content, 'result="BuildIQ · ', 'result="staWEBsity · ');
  }
  if (name === "print-signature.mjs") {
    content = replaceRequired(content, /brand\.innerHTML='[^\n]*';/, `brand.innerHTML='<img src="../assets/stawebsity-logo-primary.svg" alt="staWEBsity">';`);
    content = content.replaceAll("BuildIQ", "staWEBsity");
  }
  if (name === "print-signature.css") {
    content = content.replaceAll("BuildIQ", "staWEBsity");
    content += '\n@media print{#printWorksheet .signature-brand img{width:42mm;height:auto}}\n';
  }
  await write(path, content);
}
