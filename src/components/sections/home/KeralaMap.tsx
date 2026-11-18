import Link from "next/link";
import { districtLabels, home } from "@/data/home";
import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";

/**
 * Figma "Kerala map" (desktop only). The whole map is one prototype link
 * (go:03 → Browse by place). Geometry is copied from Figma: 330.781 × 580
 * frame, district group inset 2.98% 4% 2.86% 4%, Ernakulam marker inset
 * 59.44% 35.1% 38.62% 61.5%.
 */
export function KeralaMap({ lang }: { lang: Lang }) {
  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <Link
        href={routes.browse}
        aria-label={home.mapAlt[lang]}
        className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
      >
        <div className="relative h-[580px] w-[330.781px] overflow-hidden">
          <div className="absolute" style={{ inset: "2.98% 4% 2.86% 4%" }}>
            <div className="absolute" style={{ inset: "-0.14% -0.24%" }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- Figma vector asset rendered as-is */}
              <img src="/assets/maps/kerala-districts.svg" alt="" className="block size-full max-w-none" />
            </div>
          </div>

          {districtLabels.map((d) => (
            <p
              key={d.name.en}
              aria-hidden
              className={`font-ml absolute text-center text-[7.112px] leading-normal font-bold whitespace-nowrap ${
                d.live ? "text-ink" : "text-map-label"
              }`}
              style={{ inset: d.inset[lang] }}
            >
              {d.name[lang]}
            </p>
          ))}

          <div className="absolute" style={{ inset: "59.44% 35.1% 38.62% 61.5%" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Figma vector asset rendered as-is */}
            <img src="/assets/maps/ernakulam-marker.svg" alt="" className="absolute inset-0 block size-full max-w-none" />
          </div>
          <div className="absolute" style={{ inset: "59.44% 35.1% 38.62% 61.5%" }}>
            <div className="absolute" style={{ inset: "-8.82%" }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- Figma vector asset rendered as-is */}
              <img src="/assets/maps/ernakulam-marker-outline.svg" alt="" className="block size-full max-w-none" />
            </div>
          </div>
        </div>
      </Link>
      <p className="t-caption whitespace-nowrap text-muted">{home.mapCaption[lang]}</p>
    </div>
  );
}
