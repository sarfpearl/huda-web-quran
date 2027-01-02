import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { readDataJson } from "../../src/lib/dataFile.ts";

// Off disk (a page rendered on Vercel) the read goes to R2, and the URL must
// change with each deployment, or Vercel's data cache keeps the old text.
test("R2 data read names the deployment", async () => {
  process.chdir(await mkdtemp(path.join(os.tmpdir(), "data-file-")));
  const urls = [];
  globalThis.fetch = async (url) => (urls.push(String(url)), Response.json([]));
  process.env.DATA_VERSION = "dpl_1";
  await readDataJson("quran-verses/2.json");
  delete process.env.DATA_VERSION;
  await readDataJson("quran-verses/2.json");
  assert.deepEqual(urls, [
    "https://media.hudaguidance.com/data/quran-verses/2.json?v=dpl_1",
    "https://media.hudaguidance.com/data/quran-verses/2.json",
  ]);
});
