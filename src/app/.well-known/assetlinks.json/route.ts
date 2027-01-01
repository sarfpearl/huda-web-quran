// Android App Links for the HuDa mobile app. ANDROID_CERT_SHA256 (Vercel env) holds the release
// signing key's SHA-256 fingerprint(s), comma-separated, "AA:BB:…". Without it: 404.
const PACKAGE = "com.huda.rightguidance";

export const dynamic = "force-static";

export function GET() {
  const prints = (process.env.ANDROID_CERT_SHA256 ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));
  if (prints.length === 0) return new Response("Not found", { status: 404 });
  return Response.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: PACKAGE, sha256_cert_fingerprints: prints },
    },
  ]);
}
