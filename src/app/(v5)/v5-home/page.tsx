import Image from "next/image";
import { getLang } from "@/lib/get-lang";
import { HomeLanguageSwitch } from "@/components/sections/home/HomeLanguageSwitch";
import { HomeSearch } from "@/components/sections/home/HomeSearch";
import { PilotCard } from "@/components/sections/home/PilotCard";
import { KeralaMap } from "@/components/sections/home/KeralaMap";

/**
 * A – Find → 01 Home, from Figma "Kerala first (v3)" (the only page built from v3; every other page follows v5):
 * Desktop (≥1024): EN 01 Home 37:7631 / ML 01 Home 37:7760 (1440 wide).
 * Phone (<1024):   EN Phone Home 37:7559 / ML Phone Home 37:8779 (390 wide); no card or map.
 * 9 px gold strip, 70 px header with only the language control, then the hero section (#FBF3DC). The v3 frames end
 * with a footer and a second gold strip inside it; both are left out (no page shows a footer).
 * Desktop row: left column (471) · 40 · card (320) · 20 · map (365); side padding 112 at 1440, down to 40,
 * and below 1296 px the map wraps under the row, as the v5 Home did (no Figma frame between 390 and 1440).
 */
export default async function HomePage() {
  const lang = await getLang();

  return (
    <>
      <header>
        <Image src="/assets/home-v3/gold-strip.svg" alt="" width={1440} height={9} unoptimized priority className="block h-[9px] w-full" />
        <div className="flex h-[70px] items-start justify-end bg-page px-4 pt-[14px] desktop:px-20">
          <HomeLanguageSwitch lang={lang} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1">
        <div className="flex flex-col items-center px-4 pt-6 pb-16 desktop:flex-row desktop:flex-wrap desktop:items-start desktop:px-[clamp(40px,calc((100vw_-_1216px)/2),112px)] desktop:pt-10 desktop:pb-16">
          <div className="w-full desktop:mt-[116.5px] desktop:w-auto desktop:lang-ml:mt-[101.2px]">
            <HomeSearch lang={lang} />
          </div>
          <div className="hidden desktop:contents">
            <div className="ml-10 mt-[229.3px]">
              <PilotCard lang={lang} />
            </div>
            <div className="min-[1296px]:ml-5">
              <KeralaMap lang={lang} />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
