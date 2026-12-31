import { SaveAreaButton } from "@/components/my-area";
import { MiniHero } from "./MiniHero";
import { PlaceCrumbs } from "./PlaceCrumbs";
import { PlaceTitle } from "./PlaceTitle";
import { TermPill } from "./TermPill";
import type { PlaceHeaderProps } from "./places.types";

/** The top of every place page (#247): a low picture, so the name and who represents the place show without scrolling. */
export function PlaceHeader({ lang, art, trail, term, area, ...title }: PlaceHeaderProps) {
  return (
    <>
      {art && <MiniHero lang={lang} art={art} className="mb-4.75" />}
      <PlaceCrumbs lang={lang} trail={trail} />
      <PlaceTitle lang={lang} {...title} />
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <TermPill lang={lang} {...term} />
        <SaveAreaButton lang={lang} area={area} />
      </div>
    </>
  );
}
