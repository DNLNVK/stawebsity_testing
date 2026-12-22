import { readFile, writeFile } from "node:fs/promises";

const databaseId = process.env.BUILD_IQ_D1_DATABASE_ID?.trim();
if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(databaseId || "")) {
  throw new Error("Set BUILD_IQ_D1_DATABASE_ID to the private Academy D1 database ID.");
}

const config = JSON.parse(await readFile(new URL("./wrangler.example.jsonc", import.meta.url), "utf8"));
if (config.assets?.run_worker_first !== true || config.preview_urls !== false) {
  throw new Error("The private deployment requires Worker-first routing and disabled previews.");
}

await import("./build-site.mjs");
config.d1_databases[0].database_id = databaseId;
config.keep_vars = true;
await writeFile(new URL("./wrangler.jsonc", import.meta.url), JSON.stringify(config, null, 2) + "\n");
