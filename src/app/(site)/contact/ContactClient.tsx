"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Accent, Eyebrow, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { sendFeedback, FEEDBACK_MAX_CHARS, type FeedbackKind } from "@/lib/feedback";
import { CONTACT } from "./content";

const EMAIL = "huda.sarf@gmail.com";
/** Topic order matches CONTACT.*.topics: Feedback, Translation mistake, Audio or reciter, Feature idea, Something else. */
const TOPIC_KIND: FeedbackKind[] = ["other", "issue", "issue", "improvement", "other"];
const MISTAKE = 1;
const HELP_HREF = ["/faq", "/learn", "/support"];

/** Form states — not in the design; short copy added for them. */
const STATUS = {
  en: { sending: "Sending…", sent: "Thank you — your message reached us.", mail: "We couldn't send it from here, so your email app is opening with the message ready. You can also write to", empty: "Please write a message first." },
  ta: { sending: "அனுப்பப்படுகிறது…", sent: "நன்றி — உங்கள் செய்தி எங்களை வந்தடைந்தது.", mail: "இங்கிருந்து அனுப்ப முடியவில்லை; செய்தி தயாராக உங்கள் மின்னஞ்சல் ஆப் திறக்கிறது. நீங்கள் நேரடியாகவும் எழுதலாம்:", empty: "முதலில் ஒரு செய்தியை எழுதுங்கள்." },
};

const FIELD = "flex min-w-0 flex-col gap-1.5 text-[13px] font-medium text-[#2c322f]";
const INPUT =
  "box-border min-h-12 w-full rounded-xl border border-sand-300 bg-sand-50 px-3.5 py-3 text-[15px] font-normal text-[#141716] focus:border-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-700/30";

export default function ContactClient() {
  const c = useCopy(CONTACT);
  const s = useCopy(STATUS);
  const { lang } = useSiteLang();
  const ta = useTamilClass();
  const t = c.t;

  const [topic, setTopic] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [ref, setRef] = useState("");
  const [mLang, setMLang] = useState(0);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "mail" | "empty">("idle");

  const isMistake = topic === MISTAKE;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) {
      setState("empty");
      return;
    }
    const en = CONTACT.en;
    const head = [
      `[Website contact] ${en.topics[topic]}`,
      name.trim() && `Name: ${name.trim()}`,
      email.trim() && `Email: ${email.trim()}`,
      isMistake && ref.trim() && `Surah:Ayah: ${ref.trim()}`,
      isMistake && `Language: ${en.langs[mLang]}`,
    ].filter(Boolean) as string[];
    const body = [...head, "", message.trim()].join("\n");
    setState("sending");
    let ok = false;
    try {
      const res = await sendFeedback({ kind: TOPIC_KIND[topic], message: body.slice(0, FEEDBACK_MAX_CHARS), screenshot: null, uiLang: lang });
      ok = res.ok;
    } catch {
      ok = false;
    }
    if (ok) {
      setState("sent");
      setMessage("");
      setRef("");
      return;
    }
    setState("mail");
    const subject = `HuDa — ${en.topics[topic]}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <div className={ta}>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="contact" tone="light" />
      </div>

      <section className="bg-[linear-gradient(180deg,#f5f1e8_0%,#fbf9f4_100%)]">
        <Wrap className="pb-[clamp(28px,4vw,40px)] pt-[clamp(40px,6vw,68px)]">
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <h1 className="m-0 mt-3 max-w-[760px] text-[clamp(34px,5.4vw,56px)] font-semibold leading-[1.1] tracking-[-.8px] text-primary-900">
            {t.titleA}
            <Accent className="text-gold-600">{t.titleB}</Accent>
          </h1>
          <p className="m-0 mt-3.5 max-w-[620px] text-[clamp(15px,1.6vw,17px)] leading-[1.7] text-[#5a625e]">{t.lead}</p>
        </Wrap>
      </section>

      <Wrap className="pb-[clamp(64px,8vw,100px)] pt-[clamp(20px,3vw,32px)]">
        <div className="flex flex-col gap-7 min-[901px]:flex-row min-[901px]:items-start">
          {/* Form */}
          <form onSubmit={onSubmit} noValidate className="box-border flex w-full min-w-0 flex-1 flex-col gap-[18px] rounded-[26px] border border-sand-200 bg-white px-5 py-6 sm:p-9">
            <fieldset className="m-0 min-w-0 border-0 p-0">
              <legend className="mb-2.5 p-0 text-[13px] font-medium text-[#2c322f]">{t.about}</legend>
              <div role="radiogroup" aria-label={t.about} className="flex flex-wrap gap-2">
                {c.topics.map((label, i) => {
                  const on = i === topic;
                  return (
                    <button
                      key={label}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setTopic(i)}
                      className={`min-h-11 cursor-pointer rounded-full border px-4 py-2.5 text-[14px] ${on ? "border-primary-700 bg-primary-700 font-semibold text-white" : "border-sand-300 bg-white font-medium text-primary-900"}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <label className={FIELD}>
                {t.name}
                <input type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={INPUT} />
              </label>
              <label className={FIELD}>
                {t.email}
                <input type="email" autoComplete="email" placeholder={t.emailPh} value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} />
              </label>
            </div>

            {isMistake && (
              <div className="flex flex-col gap-3 rounded-2xl bg-sand-100 p-4">
                <p className="m-0 text-[13px] leading-[1.6] text-[#5a625e]">{t.where}</p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <label className={FIELD}>
                    Surah : Ayah
                    <input type="text" inputMode="numeric" placeholder={t.refPh} value={ref} onChange={(e) => setRef(e.target.value)} className={INPUT} />
                  </label>
                  <label className={FIELD}>
                    {t.language}
                    <span className="relative block">
                      <select value={mLang} onChange={(e) => setMLang(Number(e.target.value))} className={`${INPUT} cursor-pointer appearance-none pr-11`}>
                        {c.langs.map((l, i) => (
                          <option key={l} value={i}>
                            {l}
                          </option>
                        ))}
                      </select>
                      <SiteIcon name="chevronDown" size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5a625e]" />
                    </span>
                  </label>
                </div>
              </div>
            )}

            <label className={FIELD}>
              {t.message}
              <textarea
                rows={5}
                placeholder={isMistake ? t.phMistake : t.phMsg}
                value={message}
                maxLength={FEEDBACK_MAX_CHARS}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (state === "empty" || state === "sent") setState("idle");
                }}
                className={`${INPUT} min-h-[130px] resize-y`}
              />
            </label>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="submit"
                disabled={state === "sending"}
                className="min-h-[50px] cursor-pointer rounded-full border-0 bg-primary-700 px-[26px] py-3.5 text-[15px] font-semibold text-white hover:bg-primary-900 disabled:opacity-60"
              >
                {state === "sending" ? s.sending : t.send}
              </button>
              <span className="flex-[1_1_220px] text-[12px] text-[#5a625e]">
                {t.privacyNote}{" "}
                <Link href="/legal" className="text-primary-700 hover:text-primary-900">
                  {t.privacy}
                </Link>
              </span>
            </div>

            <div aria-live="polite" className="text-[14px] leading-[1.6]">
              {state === "sent" && (
                <p className="m-0 flex items-center gap-2 rounded-xl bg-[#eef6f1] px-3.5 py-3 font-medium text-primary-700">
                  <SiteIcon name="check" size={18} />
                  {s.sent}
                </p>
              )}
              {state === "mail" && (
                <p className="m-0 rounded-xl bg-sand-100 px-3.5 py-3 text-[#2c322f]">
                  {s.mail}{" "}
                  <a href={`mailto:${EMAIL}`} className="break-all font-semibold text-primary-700">
                    {EMAIL}
                  </a>
                </p>
              )}
              {state === "empty" && <p className="m-0 text-[#a3412c]">{s.empty}</p>}
            </div>
          </form>

          {/* Side */}
          <aside className="box-border flex w-full min-w-0 flex-col gap-4 min-[901px]:w-[360px] min-[901px]:flex-none">
            <div className="rounded-3xl bg-primary-900 px-5 py-6 text-sand-100 sm:p-7">
              <span className="grid h-[46px] w-[46px] place-items-center rounded-[14px] bg-[rgba(217,184,113,.18)] text-gold-300">
                <SiteIcon name="mail" size={22} />
              </span>
              <h2 className="m-0 mb-1 mt-3.5 text-[18px] font-semibold">{t.preferEmail}</h2>
              <a href={`mailto:${EMAIL}`} className="inline-flex min-h-11 items-center break-all text-[16px] font-semibold text-gold-300 hover:text-gold-400">
                {EMAIL}
              </a>
              <p className="m-0 mt-1.5 text-[13px] leading-[1.6] text-sand-300">{t.replyTime}</p>
            </div>
            <div className="rounded-3xl border border-sand-200 bg-white px-5 py-6 sm:p-7">
              <h2 className="m-0 mb-1.5 text-[16px] font-semibold text-primary-900">{t.maybe}</h2>
              {c.help.map((h, i) => (
                <Link key={h} href={HELP_HREF[i]} className="box-border flex min-h-11 items-center justify-between gap-2.5 border-t border-sand-100 py-3 text-[14px] text-[#2c322f] no-underline hover:text-primary-700">
                  {h}
                  <span aria-hidden="true" className="text-gold-600">
                    ›
                  </span>
                </Link>
              ))}
            </div>
            <div className="rounded-3xl bg-sand-100 px-5 py-6 sm:p-7">
              <h2 className="m-0 mb-1.5 text-[16px] font-semibold text-primary-900">{t.foundTitle}</h2>
              <p className="m-0 text-[13px] leading-[1.6] text-[#5a625e]">{t.foundBody}</p>
            </div>
          </aside>
        </div>
      </Wrap>
    </div>
  );
}
