import { NextResponse, type NextRequest } from "next/server";

/**
 * Google's redirect-mode sign-in (the iPhone Home-Screen app, where Google's
 * pop-up can't hand back) posts here: `credential` (the ID token) and
 * `g_csrf_token`, which must match Google's cookie of the same name. The token
 * goes on to /auth/callback in the URL fragment — never stored or logged here;
 * the page there hands it to Supabase with the nonce it kept (lib/auth/account).
 */
export async function POST(req: NextRequest) {
  const back = new URL("/auth/callback", req.url);
  let credential: FormDataEntryValue | null = null;
  let csrf: FormDataEntryValue | null = null;
  try {
    const form = await req.formData();
    credential = form.get("credential");
    csrf = form.get("g_csrf_token");
  } catch {}
  const cookie = req.cookies.get("g_csrf_token")?.value;
  if (typeof credential !== "string" || !credential || typeof csrf !== "string" || !cookie || csrf !== cookie) {
    back.searchParams.set("error", "google");
    return NextResponse.redirect(back, 303);
  }
  back.hash = `g_id=${encodeURIComponent(credential)}`;
  return NextResponse.redirect(back, 303);
}
