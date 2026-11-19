import type { Metadata } from "next";
import Link from "next/link";
import { absoluteUrl, shareMetadata } from "@/lib/site";

// The privacy policy for the HuDa mobile app (App Store / Play Store listing link) and this
// web app. Wording drafted for the owner's review — keep it in step with what the apps do.
const UPDATED = "19 November 2026";
const CONTACT = "huda.sarf@gmail.com";

const title = "Privacy Policy";
const description = "How HuDa's mobile app and web Quran handle your data: what we keep, why, and how to delete it.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/privacy" },
  ...shareMetadata({ title: `${title} · HuDa`, description, url: absoluteUrl("/privacy") }),
};

type Section = { id: string; heading: string; tamil: string; body: React.ReactNode };

const SECTIONS: Section[] = [
  {
    id: "short",
    heading: "The short version",
    tamil: "சுருக்கமாக",
    body: (
      <ul>
        <li>HuDa has no ads, sells nothing and shares your data with no one for marketing.</li>
        <li>Prayer times and the Qibla are worked out on your phone. Your exact location is used for them and is never sold.</li>
        <li>An account only syncs your own prayer log, Qaḍā list, reminders and progress between your devices.</li>
        <li>You can delete your account and its data at any time from inside the app.</li>
      </ul>
    ),
  },
  {
    id: "app-data",
    heading: "What the mobile app keeps",
    tamil: "மொபைல் ஆப் சேமிப்பவை",
    body: (
      <>
        <p>
          <strong>Account.</strong> You can sign in with Google, Apple, a phone number, or continue as a guest. Sign-in is
          handled by Google Firebase Authentication, which stores your account ID and the email address or phone number you
          used. A phone sign-in sends a one-time code by SMS through Firebase.
        </p>
        <p>
          <strong>Your prayer data.</strong> Your prayer log, Qaḍā list, reminder and Iqamah settings, madhab, Quran
          progress, goals, Tasbih counts and Giving notes are stored in Google Cloud Firestore under your account, so they
          follow you to a new phone. Only you can read or change them.
        </p>
        <p>
          <strong>Location.</strong> With your permission the app reads your location to calculate prayer times and the
          Qibla direction on your device. The place you choose (coordinates, city and country) is saved to your account so
          your times are right on every device. To show nearby masjids, the app sends the map area to Google Maps and Google
          Places.
        </p>
        <p>
          <strong>Microphone.</strong> Only when you practise recitation, the microphone and your phone&apos;s speech
          recognition (Apple or Google) check your reading. HuDa does not keep the recording.
        </p>
        <p>
          <strong>On your phone only.</strong> Notification times, appearance, the masjid cache and similar settings stay on
          your device. Reminders are scheduled by your phone itself.
        </p>
      </>
    ),
  },
  {
    id: "web-data",
    heading: "What the web Quran keeps",
    tamil: "வெப் குர்ஆன் சேமிப்பவை",
    body: (
      <p>
        The web app needs no account. It remembers your settings (reciter, translation, theme) in your browser. If you like
        or comment on a verse, a random visitor ID and your comment are stored in our Supabase database. We count page
        visits with Vercel Web Analytics, which uses no cookies and does not identify you.
      </p>
    ),
  },
  {
    id: "services",
    heading: "Services we rely on",
    tamil: "நாங்கள் பயன்படுத்தும் சேவைகள்",
    body: (
      <ul>
        <li>Google Firebase (Authentication, Cloud Firestore, App Check) — accounts and sync.</li>
        <li>Google Maps Platform (Maps, Places) — the location picker and nearby masjids.</li>
        <li>Supabase and Vercel — the web app&apos;s comments and hosting.</li>
        <li>Cloudflare R2 — Quran audio files.</li>
      </ul>
    ),
  },
  {
    id: "children",
    heading: "Children",
    tamil: "குழந்தைகள்",
    body: <p>HuDa is suitable for all ages and is not directed at children under 13. We do not knowingly collect their data.</p>,
  },
  {
    id: "delete",
    heading: "Deleting your data",
    tamil: "உங்கள் தரவை நீக்குதல்",
    body: (
      <>
        <p>
          In the app, go to <strong>More → Settings → Delete account</strong>. This removes your account and everything
          stored under it from our servers straight away, and clears HuDa&apos;s data from that phone.
        </p>
        <p>
          You can also email <a href={`mailto:${CONTACT}?subject=Delete%20my%20HuDa%20account`}>{CONTACT}</a> from the
          address or with the phone number on the account, and we will delete it within 30 days.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    heading: "Changes and contact",
    tamil: "மாற்றங்களும் தொடர்பும்",
    body: (
      <p>
        If this policy changes we will update the date above and, for important changes, tell you in the app. Questions:{" "}
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <main
      data-not-found
      className="min-h-[100dvh] bg-[rgb(var(--background))] px-5 pb-24 pt-14 text-[rgb(var(--foreground))] select-text"
    >
      <article className="mx-auto max-w-2xl">
        <Link href="/" className="inline-flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/huda-logo.webp?v=3" alt="HuDa" width={48} height={48} className="h-12 w-12" />
          <span className="text-sm font-semibold tracking-[0.25em] text-gold-600 dark:text-gold-400">HUDA</span>
        </Link>

        <h1 className="mt-8 text-3xl font-bold">Privacy Policy</h1>
        <p className="font-tamil mt-1 text-lg text-muted">தனியுரிமைக் கொள்கை</p>
        <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>

        <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="rounded-full border border-current/15 px-3 py-1 text-sm text-muted hover:text-[rgb(var(--foreground))]"
            >
              {s.heading}
            </a>
          ))}
        </nav>

        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="mt-10 scroll-mt-8">
            <h2 className="text-xl font-semibold">{s.heading}</h2>
            <p className="font-tamil text-sm text-muted">{s.tamil}</p>
            <div className="prose-privacy mt-3 space-y-3 leading-relaxed [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
              {s.body}
            </div>
          </section>
        ))}
      </article>
    </main>
  );
}
