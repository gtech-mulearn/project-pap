import Link from "next/link";
import { districtLabelsV3, homeV3 } from "@/data/home";
import { routes } from "@/lib/routes";
import type { Lang } from "@/lib/i18n";

/** Ernakulam hover area (px in the 365 × 640 map), from the v3 "→ Map hover" hotspots (EN 97 × 71, ML 121 × 74). */
const hotspot: Record<Lang, string> = {
  en: "left-[182px] top-[352px] h-[71px] w-[97px]",
  ml: "left-[170px] top-[350px] h-[74px] w-[121px]",
};

/**
 * v3 01 Home Kerala map (desktop only): 365 × 640 frame, district group inset 2.98% 4% 2.86% 4% (inner -0.14% -0.24%),
 * labels Anek Malayalam bold (EN 7.848 px, ML 9.49 px), Ernakulam in ink, marker inset 59.44% 35.1% 38.62% 61.5%.
 * Hovering Ernakulam shows the "01 Home · Map hover" state (40:1548 / 40:2152): district #1E6B3F, label white.
 * Clicking Ernakulam (the only live district) opens /browse.
 */
export function KeralaMap({ lang }: { lang: Lang }) {
  return (
    <div role="group" aria-label={homeV3.mapAlt[lang]} className="relative h-[640px] w-[365px] shrink-0 overflow-hidden">
      <Link
        href={routes.browse()}
        aria-label={homeV3.card.name[lang]}
        className={`peer absolute z-10 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label ${hotspot[lang]}`}
      />

      <div className="absolute" style={{ inset: "2.98% 4% 2.86% 4%" }}>
        <div className="absolute" style={{ inset: "-0.14% -0.24%" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Figma vector asset rendered as-is */}
          <img src="/assets/home-v3/kerala-map.svg" alt="" className="block size-full max-w-none" />
        </div>
      </div>
      <div className="absolute opacity-0 peer-hover:opacity-100" style={{ inset: "2.98% 4% 2.86% 4%" }}>
        <div className="absolute" style={{ inset: "-0.14% -0.24%" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Figma vector asset rendered as-is */}
          <img src="/assets/home-v3/kerala-map-ernakulam-hover.svg" alt="" className="block size-full max-w-none" />
        </div>
      </div>

      {districtLabelsV3.map((d) => (
        <p
          key={d.name.en}
          aria-hidden
          className={`absolute text-center leading-normal font-bold whitespace-nowrap ${
            lang === "ml" ? "text-[9.49px]" : "text-[7.848px]"
          } ${d.live ? "text-ink peer-hover:text-on-inverse" : "text-map-label"}`}
          style={{ inset: d.inset[lang], fontFamily: "var(--font-ml)" }}
        >
          {d.name[lang]}
        </p>
      ))}

      <div className="absolute" style={{ inset: "59.44% 35.1% 38.62% 61.5%" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Figma vector asset rendered as-is */}
        <img src="/assets/home-v3/ernakulam-marker.svg" alt="" className="absolute inset-0 block size-full max-w-none" />
      </div>
      <div className="absolute" style={{ inset: "59.44% 35.1% 38.62% 61.5%" }}>
        <div className="absolute" style={{ inset: "-8.82%" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Figma vector asset rendered as-is */}
          <img src="/assets/home-v3/ernakulam-marker-outline.svg" alt="" className="block size-full max-w-none" />
        </div>
      </div>
    </div>
  );
}
