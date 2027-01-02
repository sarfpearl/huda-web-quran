// One-off upload of the REQ-009 hero video and poster to R2. Never overwrites, prints no secrets.
import fs from "node:fs";
import { S3Client, PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
for (const line of fs.readFileSync(".env.local", "utf8").split("\n")) {
  const m = line.match(/^\s*(R2_[A-Z_]+)\s*=\s*(.*?)\s*$/);
  if (m) process.env[m[1]] ||= m[2].replace(/^["'\[]|["'\]]$/g, "");
}
const { R2_ACCOUNT_ID: id, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env;
const Bucket = process.env.R2_BUCKET_NAME || "huda-quran-media";
const s3 = new S3Client({ region: "auto", endpoint: `https://${id}.r2.cloudflarestorage.com`, credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY } });
const dir = "office/requirements/REQ-009/video/out";
for (const [file, Key, ContentType] of [
  ["huda-app.mp4", "videos/app-demo/v1/huda-app.mp4", "video/mp4"],
  ["poster.webp", "videos/app-demo/v1/poster.webp", "image/webp"],
]) {
  const found = await s3.send(new HeadObjectCommand({ Bucket, Key })).then(() => true, (e) => { if (e.$metadata?.httpStatusCode === 404) return false; throw e; });
  if (found) { console.log("already there:", Key); continue; }
  await s3.send(new PutObjectCommand({ Bucket, Key, Body: fs.readFileSync(`${dir}/${file}`), ContentType, CacheControl: "public, max-age=31536000, immutable" }));
  console.log("uploaded:", Key);
}
