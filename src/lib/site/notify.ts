import { sendFeedback } from "@/lib/feedback";

/** A short toast at the bottom of the screen (one at a time). */
export function siteToast(text: string, ok = true) {
  document.getElementById("site-toast")?.remove();
  const el = document.createElement("div");
  el.id = "site-toast";
  el.setAttribute("role", "status");
  el.style.cssText =
    "position:fixed;left:50%;bottom:24px;transform:translate(-50%,12px);z-index:1000;max-width:calc(100vw - 32px);" +
    "padding:13px 20px;border-radius:999px;font:600 14px/1.4 var(--font-poppins),var(--font-site-tamil),sans-serif;" +
    `color:#fff;background:${ok ? "#1a5140" : "#7a2e2e"};box-shadow:0 14px 34px rgba(8,27,22,.3);opacity:0;transition:opacity .2s,transform .2s;text-align:center`;
  el.textContent = text;
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = "1";
    el.style.transform = "translate(-50%,0)";
  });
  window.setTimeout(() => {
    el.style.opacity = "0";
    window.setTimeout(() => el.remove(), 250);
  }, 3600);
}

type Said = { en: string; ta: string };

/**
 * The email sign-up forms. The address is saved with the feedback messages
 * (Supabase submit_feedback, kind "other") under `label`, so the owner can find
 * them. Only a toast answers — no email app opens, nothing else on the page
 * changes (owner 2026-11-24); on success the field is cleared.
 */
export async function submitEmailNotify(e: React.FormEvent<HTMLFormElement>, label: string, thanks: Said) {
  e.preventDefault();
  const form = e.currentTarget;
  const input = form.querySelector<HTMLInputElement>('input[type="email"]');
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (button?.disabled) return;
  const email = input?.value.trim() ?? "";
  const ta = document.documentElement.lang === "ta";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    input?.focus();
    siteToast(ta ? "சரியான மின்னஞ்சலைத் தாருங்கள்" : "Please enter a valid email", false);
    return;
  }
  if (button) button.disabled = true;
  let ok = false;
  try {
    ok = (await sendFeedback({ kind: "other", message: `${label}: ${email}`, screenshot: null, uiLang: ta ? "ta" : "en" })).ok;
  } catch {
    ok = false;
  }
  if (button) button.disabled = false;
  if (ok) {
    if (input) input.value = "";
    siteToast(ta ? thanks.ta : thanks.en);
  } else {
    siteToast(ta ? "இப்போது சேமிக்க முடியவில்லை — சிறிது நேரம் கழித்து முயலுங்கள்." : "Couldn’t save that just now — please try again later.", false);
  }
}

/** The "tell me when the app is out" forms (/home, /app). */
export const submitLaunchNotify = (e: React.FormEvent<HTMLFormElement>) =>
  submitEmailNotify(e, "App launch notify", { en: "Thank you! We’ll email you when the app is out.", ta: "நன்றி! செயலி வெளிவந்ததும் உங்களுக்கு எழுதுவோம்." });
