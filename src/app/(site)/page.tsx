import type { Metadata } from "next";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import HomeClient from "./home/HomeClient";

const title = "HuDa — Hear every word of the Quran, and its meaning";
const description = `Free Quran app: ${RECITER_COUNT} reciters, ${WORD_SYNC_RECITER_COUNT} with word-by-word highlighting, the meaning in 47 languages, and the meaning spoken aloud in Tamil, English, Hindi, Urdu, Bengali and Indonesian. Web today; Android and iOS soon.`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  ...shareMetadata({ title, description, url: absoluteUrl("/") }),
};

// HuDa added to a home screen before the move (start_url was "/") still opens
// "/": send it on to the app before anything paints (owner 2026-11-30: the
// website is at "/", the app at "/web-quran").
const TO_APP = `try{if(matchMedia("(display-mode: standalone)").matches||navigator.standalone===true)location.replace("/web-quran"+location.search)}catch(e){}`;

export default function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: TO_APP }} />
      <HomeClient />
    </>
  );
}
