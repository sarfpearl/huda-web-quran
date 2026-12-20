import type { Metadata } from "next";
import { HudaLoader } from "@/components/ui/HudaLoader";
import { hudaLoaderEngine } from "@/lib/loaders/hudaLoaders";
import { mediaUrl } from "@/lib/media";

export const metadata: Metadata = {
  title: "Loaders",
  robots: { index: false, follow: false },
};

// The look names, read from the engine (defining it touches no browser API).
const ENGINE = hudaLoaderEngine({});
const NAMES: string[] = ENGINE.names;
const BOLD: string[] = ENGINE.bold;
const COVER = mediaUrl("/assets/images/bayan/quran.jpg");

// Every loader look side by side, for review. Not linked from the app.
export default function LoadersPage() {
  return (
    <main className="min-h-dvh bg-[#0e100f] px-4 py-10 text-[#e9e2d3]">
      <h1 className="text-center font-poppins text-2xl font-bold text-[#fcd34d]">HuDa loaders</h1>
      <p className="mt-1 text-center text-sm text-[#e9e2d3]/60">
        {NAMES.length} looks. Each app open shows one from start to finish, a different one each open; none
        repeats until all have shown.
      </p>
      <h2 className="mt-10 text-center font-poppins text-lg font-semibold text-[#fcd34d]">Player cover ({BOLD.length})</h2>
      <p className="mt-1 text-center text-sm text-[#e9e2d3]/60">
        Over the round cover in the player only the thick looks show, drawn heavier, so they read over the photo.
      </p>
      <div className="mx-auto mt-6 grid max-w-4xl grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8">
        {BOLD.map((name) => (
          <section key={name} className="flex flex-col items-center">
            <span
              className="relative grid h-[84px] w-[84px] place-items-center overflow-hidden rounded-full bg-cover bg-center ring-2 ring-white/30"
              style={{ backgroundImage: `url(${COVER})` }}
            >
              <span className="absolute inset-0 grid place-items-center bg-black/20 [&>*]:[filter:drop-shadow(0_1px_3px_rgba(0,0,0,0.9))]">
                <HudaLoader name={name} bold className="text-[30px]" label={name} />
              </span>
            </span>
            <p className="mt-2 font-mono text-xs text-[#fcd34d]">{name}</p>
          </section>
        ))}
      </div>
      <h2 className="mt-12 text-center font-poppins text-lg font-semibold text-[#fcd34d]">All looks</h2>
      <div className="mx-auto mt-6 grid max-w-4xl grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
        {NAMES.map((name) => (
          <section
            key={name}
            className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/[0.03] px-2 py-6"
          >
            <HudaLoader name={name} className="text-[56px]" label={name} />
            <p className="mt-4 font-mono text-xs text-[#fcd34d]">{name}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
