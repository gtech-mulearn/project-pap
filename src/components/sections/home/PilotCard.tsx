import Image from "next/image";
import Link from "next/link";
import { homeV3 } from "@/data/home";
import type { Lang } from "@/lib/i18n";

/**
 * v3 01 Home Ernakulam card (desktop only): photo 310.056 × 215.427 (r 22) centred over a 320 px white card
 * (r 18, #EFE6CC border) 4.27 px below it. "LIVE NOW" pill (#1E6B3F, r 13) 14.7 / 24.75 px into the photo.
 * Card: name (22 px, #1E6B3F), district (16.5 px), place (14 px), "Explore Ernakulam ›" button (286 × 40, r 10,
 * v3 go: 02 Place), photo credit (11 px). Only the button is a link, as in the v3 prototype.
 * Line heights are the Figma text-box heights (EN Latin ≈ 1.1 em, ML ≈ 1.45 em) and the gaps are the distances
 * between those boxes, so every line sits where the v3 frame draws it.
 */
export function PilotCard({ lang }: { lang: Lang }) {
  const card = homeV3.card;

  return (
    <div className="flex w-[320px] shrink-0 flex-col items-center">
      <div className="relative h-[215.427px] w-[310.056px] overflow-hidden rounded-[22px]">
        <Image
          src="/assets/images/ernakulam-fishing-nets.jpg"
          alt={card.photoAlt[lang]}
          fill
          sizes="311px"
          priority
          // v3 stretches the 720 × 480 photo to the 310 × 215 box (object-fill), it does not crop it
          className="pointer-events-none object-fill"
        />
        <span
          className={`absolute top-[24.75px] left-[14.714px] flex items-start rounded-[13px] bg-[#1e6b3f] px-[12.3px] text-[12px] font-bold whitespace-nowrap text-on-inverse ${
            lang === "ml" ? "h-[31.2px] pt-[6.66px] leading-[17px]" : "h-[30.157px] min-w-[81.36px] pt-[7.76px] leading-[13px]"
          }`}
        >
          {card.badge[lang]}
        </span>
      </div>

      <div className="mt-[4.27px] flex w-full flex-col items-start rounded-[18px] border border-[#efe6cc] bg-surface px-4 pt-[9px] pb-[15px] text-left">
        <p className="text-[22px] leading-[32px] font-bold whitespace-nowrap text-[#1e6b3f]" style={{ fontFamily: "var(--font-ml)" }}>
          {card.name[lang]}
        </p>
        <p className="-mt-[3.2px] text-[16.5px] leading-[18px] font-bold whitespace-nowrap text-ink lang-ml:-mt-[1.2px] lang-ml:leading-[24px]">
          {card.district[lang]}
        </p>
        <p className="mt-[2.5px] text-[14px] leading-[15px] whitespace-nowrap text-[#4b5560] lang-ml:mt-[1.5px] lang-ml:leading-[20px]">
          {card.place[lang]}
        </p>
        <Link
          href={card.href}
          className="mt-3 flex h-10 w-full items-start justify-center rounded-[10px] bg-inverse pt-[10.5px] text-[14.5px] leading-[16px] font-bold whitespace-nowrap text-on-inverse focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label lang-ml:mt-2.5 lang-ml:pt-2.5 lang-ml:leading-[21px]"
        >
          {card.cta[lang]}
        </Link>
        <p className="mt-[5px] text-[11px] leading-[12px] whitespace-nowrap text-[#85919a] lang-ml:mt-1.5 lang-ml:leading-[16px]">
          {card.credit[lang]}
        </p>
      </div>
    </div>
  );
}
