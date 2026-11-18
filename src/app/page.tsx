import { getLang } from "@/lib/get-lang";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { HomeSearch } from "@/components/sections/home/HomeSearch";
import { PilotCard } from "@/components/sections/home/PilotCard";
import { KeralaMap } from "@/components/sections/home/KeralaMap";

/**
 * A – Find → 01 Home.
 * Desktop (≥1024): Figma 198:4584 (EN) / 198:4699 (ML) — Main px 120, py 72, gap 48.
 * Phone (<1024):   Figma 198:4814 (EN) / 198:4869 (ML) — Main px 16, pt 48, pb 72; no card or map.
 */
export default async function HomePage() {
  const lang = await getLang();

  return (
    <>
      <SiteHeader lang={lang} variant="home" />
    <main className="mx-auto w-full max-w-[1440px] flex-1">
      <div className="flex flex-col items-center gap-5 px-4 pt-12 pb-[72px] desktop:flex-row desktop:flex-wrap desktop:items-center desktop:gap-12 desktop:px-[clamp(40px,calc((100vw_-_1197px)/2),120px)] desktop:py-[72px]">
        <HomeSearch lang={lang} />
        <div className="hidden desktop:contents">
          <PilotCard lang={lang} />
          <KeralaMap lang={lang} />
        </div>
      </div>
    </main>
    </>
  );
}
