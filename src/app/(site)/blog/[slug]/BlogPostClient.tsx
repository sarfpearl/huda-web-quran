"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { AyahDemo } from "@/components/site/AyahDemo";
import { SiteIcon, type SiteIconName } from "@/components/site/icons";
import { Accent, Eyebrow, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";
import { BLOG, FEATURED_IMGS, FEATURED_SLUG, blogImg } from "../content";
import { POST } from "./content";
import { BODY, POST_DATE, POST_DATE_ISO, type Block } from "./posts";

/** Arabic (QPC Uthmani) and English/Tamil meaning per "surah:ayah", read by the page at build time. */
export type AyahTexts = Record<string, { ar: string; en: string; ta: string }>;

const SHARE_ICON: SiteIconName[] = ["link", "whatsapp", "share"];
/** Not in the design: the "copied" state. */
const EXTRA = {
  en: { copied: "Link copied" },
  ta: { copied: "இணைப்பு நகலெடுக்கப்பட்டது" },
};

const PROSE_P = "m-0 mb-[18px] text-[16px] leading-[1.8] text-[#2c322f] sm:text-[17px]";
const PROSE_H2 = "m-0 mb-3 mt-10 text-[clamp(22px,2.8vw,28px)] font-semibold leading-[1.25] text-primary-900";

export default function BlogPostClient({ slug, ayat }: { slug: string; ayat: AyahTexts }) {
  const { t, share } = useCopy(POST);
  const { lang } = useSiteLang();
  const blog = useCopy(BLOG);
  const extra = useCopy(EXTRA);
  const ta = useTamilClass();
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && !!navigator.share), []);

  const featured = slug === FEATURED_SLUG;
  const post = blog.posts.find((p) => p.slug === slug);
  const tag = featured ? t.guide : (post?.tag ?? t.guide);
  const img = featured ? FEATURED_IMGS[lang] : (post?.img ?? FEATURED_IMGS[lang]);
  const featTime = blog.t.featMeta.split(" · ").pop() ?? "";
  const readTime = featured ? featTime : (post?.time ?? "");
  const body = BODY[slug]?.[lang] ?? BODY[slug]?.en ?? { excerpt: "", blocks: [] };
  // Keep reading: other posts, the same category first.
  const cat = featured ? "guide" : (post?.cat ?? "guide");
  const relatedPosts = [{ slug: FEATURED_SLUG, cat: "guide", tag: t.guide, time: featTime, title: blog.t.featTitle, img: FEATURED_IMGS[lang] }, ...blog.posts]
    .filter((p) => p.slug !== slug)
    .map((p, i) => ({ p, rank: (p.cat === cat ? 0 : 100) + i }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 3)
    .map((x) => x.p);

  const url = () => window.location.href;
  const title = () => document.title;
  async function onShare(i: number) {
    if (i === 0) {
      try {
        await navigator.clipboard.writeText(url());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        /* clipboard blocked */
      }
    } else if (i === 1) {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${title()} ${url()}`)}`, "_blank", "noopener,noreferrer");
    } else if (navigator.share) {
      navigator.share({ title: title(), url: url() }).catch(() => {});
    }
  }

  return (
    <div className={ta}>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="blog" tone="light" />
      </div>

      <article>
        {/* Header */}
        <header>
          <Wrap className="pt-[clamp(32px,5vw,52px)]">
            <div className="mx-auto max-w-[720px]">
              <nav aria-label={t.crumbs} className="text-[13px] text-[#5a625e]">
                <Link prefetch={false} href="/blog" className="inline-flex min-h-11 items-center text-primary-700 hover:text-primary-900">
                  {t.blog}
                </Link>{" "}
                › <span>{tag}</span>
              </nav>
              <Eyebrow className="mt-3">{tag}</Eyebrow>
              <h1 className="m-0 mt-2.5 text-[clamp(30px,5vw,50px)] font-semibold leading-[1.15] text-primary-900">
                {featured ? (
                  <>
                    {t.h1a} <Accent className="text-gold-600">{t.h1b}</Accent>
                  </>
                ) : (
                  post?.title
                )}
              </h1>
              <div className="mt-[22px] flex flex-wrap items-center gap-3 text-[14px] text-[#5a625e]">
                <Image src="/brand-logo-96.png" alt="" width={40} height={40} className="h-10 w-10 rounded-full bg-primary-900" />
                <span className="flex flex-col leading-[1.45]">
                  <span className="font-semibold text-primary-900">{t.author}</span>
                  <span>
                    <time dateTime={POST_DATE_ISO}>{POST_DATE[lang]}</time> · {readTime}
                  </span>
                </span>
              </div>
            </div>
          </Wrap>
        </header>

        {/* Hero image */}
        <Wrap className="pt-7">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={blogImg(img, mediaUrl)} alt="" width={1136} height={440} className="block h-[220px] w-full rounded-[18px] object-cover sm:h-[440px] sm:rounded-[28px]" />
        </Wrap>

        {/* Body */}
        <Wrap className="pt-[clamp(32px,5vw,48px)]">
          <PostBody blocks={body.blocks} ayat={ayat} />

          {/* Share */}
          <div className="mx-auto max-w-[720px]">
            <div className="flex flex-wrap items-center gap-2.5 border-y border-sand-200 py-[18px]">
              <span className="mr-1.5 text-[14px] text-[#5a625e]">{t.shareH}</span>
              {share.map((s, i) =>
                i === 2 && !canShare ? null : (
                  <button
                    key={s.label}
                    type="button"
                    aria-label={s.label}
                    onClick={() => onShare(i)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-sand-300 bg-white px-4 py-[9px] text-[14px] text-primary-900 hover:border-primary-700"
                  >
                    <SiteIcon name={SHARE_ICON[i]} size={16} />
                    {i === 0 && copied ? extra.copied : s.text}
                  </button>
                ),
              )}
            </div>
          </div>
        </Wrap>
      </article>

      {/* Related */}
      <Wrap className="pb-[clamp(64px,8vw,100px)] pt-[clamp(48px,6vw,72px)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="m-0 text-[clamp(24px,3.2vw,34px)] font-semibold leading-[1.15] text-primary-900">{t.keep}</h2>
          <Link prefetch={false} href="/blog" className="inline-flex min-h-11 items-center font-semibold text-primary-700 hover:text-primary-900">
            {t.allPosts}
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-[18px] min-[901px]:grid-cols-3">
          {relatedPosts.map((b) => (
            <Link prefetch={false} key={b.slug} href={`/blog/${b.slug}`} className="flex flex-col overflow-hidden rounded-[22px] border border-sand-200 bg-white text-inherit no-underline">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={blogImg(b.img, mediaUrl)} alt="" loading="lazy" width={380} height={170} className="block h-[170px] w-full object-cover" />
              <span className="flex flex-col gap-1.5 px-5 pb-5 pt-[18px]">
                <span className="text-[12px] font-semibold uppercase tracking-[1px] text-gold-600">{b.tag}</span>
                <span className="text-[17px] font-semibold leading-[1.4] text-primary-900">{b.title}</span>
                <span className="text-[12px] text-[#5a625e]">{b.time}</span>
              </span>
            </Link>
          ))}
        </div>
      </Wrap>
    </div>
  );
}

const LINK = "font-medium text-primary-700 underline decoration-gold-400 underline-offset-[3px] hover:text-primary-900";

/** Inline markup in post copy: [label](/path) → link, **text** → bold. */
function rich(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g).map((part, i) => {
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    if (bold) return <b key={i}>{rich(bold[1])}</b>;
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      return (
        <Link prefetch={false} key={i} href={link[2]} className={LINK}>
          {link[1]}
        </Link>
      );
    }
    return part;
  });
}

type AyahBlock = Extract<Block, { k: "ayah" }>;

/** Split the body into runs of text (720px column) and ayah figures (wider, dark). */
function PostBody({ blocks, ayat }: { blocks: Block[]; ayat: AyahTexts }) {
  const runs: ({ figure: AyahBlock } | { prose: Exclude<Block, AyahBlock>[] })[] = [];
  for (const b of blocks) {
    if (b.k === "ayah") runs.push({ figure: b });
    else {
      const last = runs[runs.length - 1];
      if (last && "prose" in last) last.prose.push(b);
      else runs.push({ prose: [b] });
    }
  }
  return (
    <>
      {runs.map((run, i) =>
        "figure" in run ? (
          <AyahFigure key={i} block={run.figure} ayat={ayat} />
        ) : (
          <div key={i} className={`mx-auto max-w-[720px] ${i > 0 ? "pt-9" : ""}`}>
            {run.prose.map((b, j) => (
              <Prose key={j} block={b} first={i > 0 && j === 0} />
            ))}
          </div>
        ),
      )}
    </>
  );
}

const LIST = "m-0 mb-[18px] pl-[22px] text-[16px] leading-[1.8] text-[#2c322f] sm:text-[17px]";

function Prose({ block: b, first }: { block: Exclude<Block, AyahBlock>; first: boolean }) {
  switch (b.k) {
    case "p":
      return <p className={PROSE_P}>{rich(b.t)}</p>;
    case "h2":
      return <h2 className={`${PROSE_H2} ${first ? "!mt-0" : ""}`}>{rich(b.t)}</h2>;
    case "h3":
      return <h3 className="m-0 mb-2.5 mt-7 text-[19px] font-semibold text-primary-900">{rich(b.t)}</h3>;
    case "ol":
      return (
        <ol className={`${LIST} list-decimal`}>
          {b.items.map((it, i) => (
            <li key={i}>{rich(it)}</li>
          ))}
        </ol>
      );
    case "ul":
      return (
        <ul className={`${LIST} list-disc`}>
          {b.items.map((it, i) => (
            <li key={i}>{rich(it)}</li>
          ))}
        </ul>
      );
    case "quote":
      return (
        <blockquote className="mx-0 my-8 border-l-[3px] border-gold-400 py-1.5 pl-[22px]">
          <p className="m-0 text-[clamp(20px,2.6vw,26px)] leading-[1.5] text-primary-900">
            <Accent>{b.t}</Accent>
          </p>
        </blockquote>
      );
    case "keys":
      return (
        <aside className="my-[30px] rounded-[22px] border border-[#d6ebe0] bg-[#eef6f1] px-6 py-[22px]">
          <Eyebrow tone="green" className="mb-2.5">{b.title}</Eyebrow>
          <ul className="m-0 list-disc pl-5 text-[16px] leading-[1.85] text-[#2c322f]">
            {b.items.map((it, i) => (
              <li key={i}>{rich(it)}</li>
            ))}
          </ul>
        </aside>
      );
  }
}

/** Ayat with a clip cut and word-timed on the recording itself (others show without audio). */
const BLOG_CLIPS: Record<string, { src: string; starts: [number, number][]; voice: "cruz"; name: [string, string] }> = {
  "2:255": { src: "/home/audio/blog-2-255.mp3", starts: [[0.12, 0], [1.06, 1], [2.06, 2], [2.86, 3], [3.56, 4], [3.96, 5], [4.76, 6], [6.76, 7], [7.12, 8], [8.36, 9], [9.62, 10], [10.2, 11], [11.56, 12], [12.1, 13], [12.48, 14], [12.74, 15], [14.12, 16], [14.72, 17], [15.02, 18], [16.08, 19], [16.94, 20], [17.32, 21], [17.92, 22], [18.78, 23], [20.7, 24], [21.42, 25], [22.94, 26], [23.72, 27], [24.12, 28], [24.74, 29], [25.94, 30], [26.58, 31], [28.26, 32], [28.82, 33], [30.04, 34], [31.52, 35], [31.94, 36], [33.48, 37], [34.28, 38], [34.94, 39], [37.14, 40], [37.78, 41], [39.02, 42], [40.44, 43], [41.52, 44], [42.08, 45], [43.34, 46], [46.14, 47], [46.78, 48], [47.84, 49]], voice: "cruz", name: ["Ash-Shatri", "அஷ்-ஷாத்ரி"] },
  "1:2": { src: "/home/audio/blog-1-2.mp3", starts: [[0.14, 0], [0.74, 1], [1.36, 2], [2.02, 3]], voice: "cruz", name: ["Ad-Dosari", "அத்-தோஸரி"] },
};

const MEANING = "mx-auto mb-0 mt-4 max-w-[560px] text-[16px] leading-[1.8] text-sand-100 [text-shadow:0_1px_3px_rgba(0,0,0,.8)]";

/** Ayah block — dark, as in the player: QPC glyphs (plain QPC text until the page font loads), then the meaning. */
function AyahFigure({ block, ayat }: { block: AyahBlock; ayat: AyahTexts }) {
  const { lang } = useSiteLang();
  const many = block.ayat.length > 1;
  return (
    <figure className="relative mx-auto mb-0 mt-2 max-w-[820px] overflow-hidden rounded-[26px] bg-primary-900 px-[18px] py-6 text-center sm:px-8 sm:py-9">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={mediaUrl(block.img)} alt="" aria-hidden="true" loading="lazy" width={820} height={360} className="absolute inset-0 h-full w-full object-cover" />
      <span aria-hidden="true" className="absolute inset-0 bg-black/[.54]" />
      {/* A single ayah with a measured clip: recited, then its meaning read aloud. */}
      {!many && BLOG_CLIPS[`${block.ayat[0][0]}:${block.ayat[0][1]}`] ? (() => {
        const [s, a] = block.ayat[0];
        const x = ayat[`${s}:${a}`] ?? { ar: "", en: "", ta: "" };
        const c = BLOG_CLIPS[`${s}:${a}`];
        return (
          <AyahDemo surah={s} ayah={a} text={x.ar} src={c.src} starts={c.starts} lang={lang === "ta" ? "ta" : "en"} voice={c.voice}
            meaning={lang === "ta" ? x.ta : x.en} className="pt-10" meaningClassName={MEANING}
            glyphClassName={x.ar.length > 160 ? "m-0 text-[24px] leading-[2.1] sm:text-[clamp(26px,3.2vw,34px)]" : "m-0 text-[30px] leading-[2] sm:text-[clamp(30px,4.4vw,46px)]"}>
            <figcaption className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <span className="text-[12px] text-sand-300">{block.credit} · {lang === "ta" ? c.name[1] : c.name[0]}</span>
              <Link prefetch={false} href={block.listen.href} className="box-border inline-flex min-h-11 items-center gap-2 rounded-full bg-gold-400 px-[18px] py-2.5 text-[14px] font-semibold text-primary-900 no-underline hover:bg-gold-300">
                <SiteIcon name="play" size={14} />
                {block.listen.label}
              </Link>
            </figcaption>
          </AyahDemo>
        );
      })() : (
      <div className="relative">
        {block.ayat.map(([s, a], i) => {
          const x = ayat[`${s}:${a}`] ?? { ar: "", en: "", ta: "" };
          const long = many || x.ar.length > 160;
          const en = <p lang="en" className={MEANING}>{x.en}</p>;
          const ta = <p lang="ta" className={`${MEANING} font-site-tamil`}>{x.ta}</p>;
          return (
            <div key={`${s}:${a}`} className={i > 0 ? "mt-7 border-t border-white/15 pt-7" : ""}>
              {many && <p className="m-0 mb-2 text-[12px] font-semibold tracking-[1px] text-gold-300">{`${s}:${a}`}</p>}
              <GlyphAyah
                surah={s}
                ayah={a}
                text={x.ar}
                active={block.active ?? -1}
                className={long ? "m-0 text-[24px] leading-[2.1] sm:text-[clamp(26px,3.2vw,34px)]" : "m-0 text-[30px] leading-[2] sm:text-[clamp(30px,4.4vw,46px)]"}
              />
              {/* Only the visitor's language (owner 2026-11-23), never both. */}
              {lang === "ta" ? ta : en}
            </div>
          );
        })}
        <figcaption className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <span className="text-[12px] text-sand-300">{block.credit}</span>
          <Link prefetch={false} href={block.listen.href} className="box-border inline-flex min-h-11 items-center gap-2 rounded-full bg-gold-400 px-[18px] py-2.5 text-[14px] font-semibold text-primary-900 no-underline hover:bg-gold-300">
            <SiteIcon name="play" size={14} />
            {block.listen.label}
          </Link>
        </figcaption>
      </div>
      )}
    </figure>
  );
}
