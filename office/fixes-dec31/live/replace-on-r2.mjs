// Replace 4 clips and 1,328 data files on R2 (31 Dec build). Deploy straight after.
//   node office/fixes-dec31/live/replace-on-r2.mjs              only compares, changes nothing
//   node office/fixes-dec31/live/replace-on-r2.mjs --execute    uploads the new files, then checks each by MD5
//   node office/fixes-dec31/live/replace-on-r2.mjs --restore    puts the old files back from the backup
// A file on R2 that is neither the backed-up old one nor the new one is left alone and reported.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
const HUDA = "/Users/pearl-9744/Claude/Projects/HuDa-Web/", MAIN = HUDA + "huda-web-quran/";
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const OLD = HUDA + "huda-media/3-working/r2-backup-2026-12-31", CLIPS = HUDA + "huda-media/3-working/r2-ready-2026-12-31";
const { S3Client, ListObjectsV2Command, PutObjectCommand } = createRequire(MAIN + "package.json")("@aws-sdk/client-s3");
for (const l of fs.readFileSync(MAIN + ".env.local", "utf8").split("\n")) {
  const m = l.match(/^(R2_[A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "").replace(/^\[|\]$/g, "");
}
const e = process.env, Bucket = e.R2_BUCKET_NAME || "huda-quran-media";
const s3 = new S3Client({ region: "auto", endpoint: `https://${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`, forcePathStyle: true,
  credentials: { accessKeyId: e.R2_ACCESS_KEY_ID, secretAccessKey: e.R2_SECRET_ACCESS_KEY } });
const md5 = (p) => crypto.createHash("md5").update(fs.readFileSync(p)).digest("hex");
const mode = process.argv[2] ?? "";
if (!["", "--execute", "--restore"].includes(mode)) { console.error("unknown option", mode); process.exit(2); }
const files = fs.readdirSync(OLD, { recursive: true }).filter((k) => /\.(json|mp3)$/.test(k)).map((key) => {
  const next = path.join(key.endsWith(".mp3") ? CLIPS : path.join(REPO, "public"), key), old = path.join(OLD, key);
  return { key, next, old, nextMd5: md5(next), oldMd5: md5(old) };
});
async function onR2() {
  const map = new Map();
  await Promise.all(["data/", "audio/meaning/v1/cruz/"].map(async (Prefix) => {
    let ContinuationToken;
    do {
      const r = await s3.send(new ListObjectsV2Command({ Bucket, Prefix, ContinuationToken }));
      for (const o of r.Contents ?? []) map.set(o.Key, o.ETag.replace(/"/g, ""));
      ContinuationToken = r.NextContinuationToken;
    } while (ContinuationToken);
  }));
  return map;
}
const now = await onR2(), todo = [], bad = [];
let ready = 0;
for (const f of files) {
  const want = mode === "--restore" ? f.oldMd5 : f.nextMd5, have = now.get(f.key);
  if (have === want) ready++;
  else if (have === f.oldMd5 || have === f.nextMd5) todo.push({ ...f, from: mode === "--restore" ? f.old : f.next, want });
  else bad.push("unexpected file on R2: " + f.key);
}
console.log({ files: files.length, alreadyRight: ready, toUpload: todo.length, unexpected: bad.length }, bad.slice(0, 10));
if (!mode || bad.length) process.exit(bad.length ? 1 : 0);
todo.sort((a, b) => a.key.endsWith(".mp3") - b.key.endsWith(".mp3")); // clips last
let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (i < todo.length) {
    const f = todo[i++], Body = fs.readFileSync(f.from), mp3 = f.key.endsWith(".mp3");
    for (let n = 1; ; n++) {
      try {
        await s3.send(new PutObjectCommand({ Bucket, Key: f.key, Body, ContentLength: Body.length,
          ContentType: mp3 ? "audio/mpeg" : "application/json; charset=utf-8",
          CacheControl: mp3 ? "public, max-age=31536000, immutable" : "public, max-age=3600, stale-while-revalidate=86400" }));
        break;
      } catch (x) { if (n >= 3) { bad.push(f.key + " " + x.message); break; } }
    }
  }
}));
const after = await onR2();
const wrong = todo.filter((f) => after.get(f.key) !== f.want).map((f) => f.key);
console.log({ uploaded: todo.length - wrong.length, wrong: wrong.length }, [...bad, ...wrong].slice(0, 20));
process.exit(bad.length || wrong.length ? 1 : 0);
