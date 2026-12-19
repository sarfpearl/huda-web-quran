import { readDataJson } from "@/lib/dataFile";

/** One ayah as the reading page shows it (from public/data/quran-verses/<n>.json). */
export interface SurahTextAyah {
  ayah: number;
  arabic: string;
  english: string;
  tamil: string;
}

/** A Surah's Arabic text with its English (Saheeh International) and Tamil (Jan Trust) meaning, read at build time. */
export async function readSurahText(surah: number): Promise<SurahTextAyah[]> {
  const rows = await readDataJson<{
    ayahNumber: number;
    textArabic: string;
    textEnglish: string;
    textTamil: string;
  }[]>(`quran-verses/${surah}.json`);
  return rows.map((r) => ({ ayah: r.ayahNumber, arabic: r.textArabic, english: r.textEnglish, tamil: r.textTamil }));
}
