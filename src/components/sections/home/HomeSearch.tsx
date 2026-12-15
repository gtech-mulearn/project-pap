import Image from "next/image";
import Link from "next/link";
import { homeV3 } from "@/data/home";
import type { Lang } from "@/lib/i18n";
import { HomeSearchForm } from "@/components/sections/home/HomeSearchForm";

/**
 * v3 01 Home left column: 76 px logo, three-line title (last line gold), search, two text links.
 * Phone: centred; links wrap left-aligned (ML) in a fit-content row. Desktop: left-aligned, 471 px wide.
 * Vertical rhythm per Figma (EN / ML): logo→title 12/14 phone, 10/12 desktop; title→search 34/32 phone,
 * 36/34 desktop; search→links 28.5/30.5.
 */
export function HomeSearch({ lang }: { lang: Lang }) {
  const [first, second, accent] = homeV3.title[lang];

  return (
    <div className="flex w-full flex-col items-center desktop:w-[471px] desktop:items-start">
      <Image src="/assets/home-v3/logo.svg" alt="" width={76} height={76} unoptimized priority className="shrink-0" />

      <h1 className="mt-3 w-full text-center text-[40px] leading-[44px] font-bold whitespace-nowrap text-ink lang-ml:mt-[14px] lang-ml:text-[34px] lang-ml:leading-[44.2px] desktop:mt-2.5 desktop:text-left desktop:text-[54px] desktop:leading-[58px] desktop:lang-ml:mt-3 desktop:lang-ml:text-[52px] desktop:lang-ml:leading-[66.5px]">
        <span className="block">{first}</span> <span className="block">{second}</span>{" "}
        <span className="block text-label">{accent}</span>
      </h1>

      <div className="mt-[34px] w-full max-w-[471px] lang-ml:mt-8 desktop:mt-9 desktop:lang-ml:mt-[34px]">
        <HomeSearchForm
          label={homeV3.search.label[lang]}
          placeholder={homeV3.search.placeholder[lang]}
          locationLabel={homeV3.search.location[lang]}
          locationHref={homeV3.search.locationHref}
        />
      </div>

      <div className="mt-[28.5px] flex w-fit max-w-full flex-wrap gap-x-[22px] gap-y-2 lang-ml:mt-[30.5px]">
        {homeV3.links.map((l) => (
          <Link
            key={l.label.en}
            href={l.href}
            className="text-[15.5px] leading-[17px] font-bold whitespace-nowrap text-ink underline lang-ml:leading-[22px] decoration-from-font [text-underline-position:from-font] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
          >
            {l.label[lang]}
          </Link>
        ))}
      </div>
    </div>
  );
}
