import { sendFeedback } from "@/lib/feedback";

/**
 * The "tell me when the app is out" email forms (/home, /app). The address is
 * saved with the feedback messages (Supabase submit_feedback, kind "other"),
 * prefixed "App launch notify:" so the owner can find them; the form is then
 * replaced by a thank-you line.
 */
export async function submitLaunchNotify(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const form = e.currentTarget;
  const input = form.querySelector<HTMLInputElement>('input[type="email"]');
  const email = input?.value.trim() ?? "";
  const ta = document.documentElement.lang === "ta";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    input?.focus();
    input?.setCustomValidity(ta ? "சரியான மின்னஞ்சலைத் தாருங்கள்" : "Please enter a valid email");
    input?.reportValidity();
    input?.addEventListener("input", () => input.setCustomValidity(""), { once: true });
    return;
  }
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (button) button.disabled = true;
  const res = await sendFeedback({ kind: "other", message: `App launch notify: ${email}`, screenshot: null, uiLang: ta ? "ta" : "en" });
  const p = document.createElement("p");
  p.setAttribute("role", "status");
  p.style.cssText = "margin:0;font-size:15px;font-weight:600;color:#1a5140";
  p.textContent = res.ok
    ? ta
      ? "நன்றி! செயலி வெளிவந்ததும் உங்களுக்கு எழுதுவோம், இன்ஷா அல்லாஹ்."
      : "Thank you! We will write to you when the app is out, in shā’ Allāh."
    : ta
      ? "இப்போது சேமிக்க முடியவில்லை. huda.sarf@gmail.com-க்கு எழுதுங்கள்."
      : "Could not save that just now. Please write to huda.sarf@gmail.com.";
  if (res.ok) form.replaceChildren(p);
  else {
    form.appendChild(p);
    if (button) button.disabled = false;
  }
}
