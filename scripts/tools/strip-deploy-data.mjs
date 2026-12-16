#!/usr/bin/env node
/**
 * Runs after `next build` (package.json "build"). On Vercel only, it removes
 * public/data from the build folder before Vercel packs the deployment: the
 * pages that need that JSON were already built from it, and the browser
 * fetches it from R2 (media.hudaguidance.com/data, src/lib/media.ts dataUrl).
 * This keeps ~170 MB out of every deployment (Vercel Hobby storage limit).
 *
 * Locally (no VERCEL env) it does nothing: dev and local builds keep
 * public/data. Upload changed data first: node scripts/tools/upload-to-r2.mjs
 * --category=data --execute (it checks by content, so only changes go up).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (!process.env.VERCEL) process.exit(0);
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public/data");
fs.rmSync(dir, { recursive: true, force: true });
console.log("strip-deploy-data: public/data removed from this deployment (served from R2)");
