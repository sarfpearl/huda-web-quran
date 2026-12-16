"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Accent, Eyebrow, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { sendFeedback, shrinkImageFile, FEEDBACK_MAX_CHARS, type FeedbackKind } from "@/lib/feedback";
import { siteToast } from "@/lib/site/notify";
import { CONTACT } from "./content";
import { mediaUrl } from "@/lib/media";

const EMAIL = "huda.sarf@gmail.com";
/** Topic order matches CONTACT.*.topics: Feedback, Translation mistake, Audio or reciter, Feature idea, Something else. */
const TOPIC_KIND: FeedbackKind[] = ["other", "issue", "issue", "improvement", "other"];
const MISTAKE = 1;
const HELP_HREF = ["/faq", "/learn", "/support"];

/** Form states — answered by a toast only (owner 2026-11-24: no email app opening). */
const STATUS = {
  en: { attach: "Add a screenshot or photo", optional: "optional", remove: "Remove the image", badImage: "That image can’t be used — try another one.", sentNoImage: "Thank you — your message reached us, but the image didn’t upload.", sending: "Sending…", sent: "Thank you — your message reached us.", failed: `Couldn’t send it just now — please try again, or write to ${EMAIL}.`, empty: "Please write a message first." },
  ta: { attach: "ஒரு screenshot அல்லது படத்தைச் சேர்க்க", optional: "விருப்பம்", remove: "படத்தை நீக்கு", badImage: "அந்தப் படத்தைப் பயன்படுத்த முடியவில்லை — வேறொன்றை முயலுங்கள்.", sentNoImage: "நன்றி — உங்கள் செய்தி வந்தடைந்தது, ஆனால் படம் பதிவேறவில்லை.", sending: "அனுப்பப்படுகிறது…", sent: "நன்றி — உங்கள் செய்தி எங்களை வந்தடைந்தது.", failed: `இப்போது அனுப்ப முடியவில்லை — மீண்டும் முயலுங்கள், அல்லது ${EMAIL}-க்கு எழுதுங்கள்.`, empty: "முதலில் ஒரு செய்தியை எழுதுங்கள்." },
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
  const [sending, setSending] = useState(false);
  // One image may go with the message (the feedback store keeps one per message).
  const [shot, setShot] = useState<Blob | null>(null);
  const [shotName, setShotName] = useState("");
  const [shotUrl, setShotUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!shot) return setShotUrl("");
    const u = URL.createObjectURL(shot);
    setShotUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [shot]);
  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    const blob = await shrinkImageFile(file);
    if (!blob) return siteToast(s.badImage, false);
    setShot(blob);
    setShotName(file.name);
  };

  const isMistake = topic === MISTAKE;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) {
      siteToast(s.empty, false);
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
    setSending(true);
    let ok = false;
    let imageLost = false;
    try {
      const res = await sendFeedback({ kind: TOPIC_KIND[topic], message: body.slice(0, FEEDBACK_MAX_CHARS), screenshot: shot, uiLang: lang });
      ok = res.ok;
      if (res.ok && shot && !res.screenshotUploaded) imageLost = true;
    } catch {
      ok = false;
    }
    setSending(false);
    if (ok) {
      siteToast(imageLost ? s.sentNoImage : s.sent, !imageLost);
      setMessage("");
      setRef("");
      setShot(null);
      return;
    }
    siteToast(s.failed, false);
  }

  return (
    <div className={ta}>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="contact" tone="light" />
      </div>

      {/* Every info-page hero carries a Surah scene (owner 2026-11-25): Ash-Sharh, the opening. */}
      <section className="relative overflow-hidden bg-primary-900 text-sand-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/049-al-hujurat.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-70" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,46,37,.92)_0%,rgba(15,46,37,.7)_55%,rgba(15,46,37,.35)_100%)]" />
        <Wrap className="relative pb-[clamp(36px,5vw,56px)] pt-[clamp(44px,6vw,72px)]">
          <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
          <h1 className="m-0 mt-3 max-w-[760px] text-[clamp(34px,5.4vw,56px)] font-semibold leading-[1.1] tracking-[-.8px] text-sand-50">
            {t.titleA}
            <Accent className="text-gold-300">{t.titleB}</Accent>
          </h1>
          <p className="m-0 mt-3.5 max-w-[620px] text-[clamp(15px,1.6vw,17px)] leading-[1.7] text-sand-200">{t.lead}</p>
        </Wrap>
      </section>

      <Wrap className="pb-[clamp(64px,8vw,100px)] pt-[clamp(28px,4vw,44px)]">
        <div className="flex flex-col gap-7 min-[901px]:flex-row min-[901px]:items-stretch">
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

            {/* The message box takes the rest of the card, so the card is as tall as the three panels beside it. */}
            <label className={`${FIELD} flex-1`}>
              {t.message}
              <textarea
                rows={5}
                placeholder={isMistake ? t.phMistake : t.phMsg}
                value={message}
                maxLength={FEEDBACK_MAX_CHARS}
                onChange={(e) => setMessage(e.target.value)}
                className={`${INPUT} min-h-[160px] flex-1 resize-y`}
              />
            </label>

            <div className="flex flex-wrap items-center gap-3">
              {shot ? (
                <span className="relative inline-flex max-w-full items-center gap-3 rounded-2xl border border-sand-300 bg-sand-50 py-2 pl-2 pr-11">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {shotUrl && <img src={shotUrl} alt="" className="h-12 w-12 flex-none rounded-lg object-cover" />}
                  <span className="min-w-0 truncate text-[13px] text-[#2c322f]">{shotName}</span>
                  <button
                    type="button"
                    onClick={() => setShot(null)}
                    aria-label={s.remove}
                    data-tip={s.remove}
                    className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-[#5a625e] hover:bg-sand-200 hover:text-primary-900"
                  >
                    <SiteIcon name="close" size={16} />
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-dashed border-sand-300 bg-white px-4 py-2 text-[13.5px] font-medium text-primary-900 hover:border-primary-700"
                >
                  <SiteIcon name="image" size={18} />
                  {s.attach}
                  <span className="font-normal text-[#5a625e]">· {s.optional}</span>
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void pickImage(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="submit"
                disabled={sending}
                className="min-h-[50px] cursor-pointer rounded-full border-0 bg-primary-700 px-[26px] py-3.5 text-[15px] font-semibold text-white hover:bg-primary-900 disabled:opacity-60"
              >
                {sending ? s.sending : t.send}
              </button>
              <span className="flex-[1_1_220px] text-[12px] text-[#5a625e]">
                {t.privacyNote}{" "}
                <Link prefetch={false} href="/legal" className="text-primary-700 hover:text-primary-900">
                  {t.privacy}
                </Link>
              </span>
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
                <Link prefetch={false} key={h} href={HELP_HREF[i]} className="box-border flex min-h-11 items-center justify-between gap-2.5 border-t border-sand-100 py-3 text-[14px] text-[#2c322f] no-underline hover:text-primary-700">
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
