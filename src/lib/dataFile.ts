import { readFile } from "node:fs/promises";
import path from "node:path";

/*
 * Server-side read of the app's JSON data (public/data/<rel>). At build time
 * the file is on disk. Pages rendered later on Vercel (the per-language
 * reading pages are built on first visit, then cached) have no public/data —
 * it is stripped from deployments (scripts/tools/strip-deploy-data.mjs) — so
 * they read the same file from R2 instead (media.hudaguidance.com/data/…).
 */
const R2 = (process.env.NEXT_PUBLIC_DATA_BASE_URL || "https://media.hudaguidance.com").replace(/\/+$/, "");

export async function readDataJson<T>(rel: string): Promise<T> {
  try {
    return JSON.parse(await readFile(path.join(process.cwd(), "public", "data", rel), "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  // Vercel keeps a force-cache response across deployments, so the URL names
  // the deployment (next.config env DATA_VERSION): a text fix is read anew.
  const version = process.env.DATA_VERSION;
  const res = await fetch(`${R2}/data/${rel}${version ? `?v=${version}` : ""}`, { cache: "force-cache" });
  if (!res.ok) throw new Error(`data/${rel}: ${res.status}`);
  return (await res.json()) as T;
}
