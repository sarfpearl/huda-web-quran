import type { Metadata } from "next";
import { RecitersView, type SiteReciter } from "@/components/site/quran/RecitersView";
import { AVAILABLE_RECITERS } from "@/lib/data/quranReciters";
import { WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { absoluteUrl, shareMetadata } from "@/lib/site";

const title = `Quran reciters — ${AVAILABLE_RECITERS.length} voices in HuDa`;
const description = `Listen to the Quran by Mishari Al-Afasy, Abdul Rahman Al-Sudais, Saad Al-Ghamdi, Abdul Basit and more — every reciter in HuDa, free, with word-by-word highlighting for ${WORD_SYNC_RECITER_COUNT} of them.`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/reciters" },
  ...shareMetadata({ title, description, url: absoluteUrl("/reciters") }),
};

export default function Page() {
  const reciters: SiteReciter[] = AVAILABLE_RECITERS.map((r) => ({
    id: r.id,
    name: r.displayName,
    ar: r.arabicName,
    style: r.style,
    country: r.country,
    photo: r.photoUrl,
  }));
  return <RecitersView reciters={reciters} />;
}
