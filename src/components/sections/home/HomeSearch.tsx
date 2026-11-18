import Link from "next/link";
import { home } from "@/data/home";
import { site } from "@/data/site";
import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { TileIcon } from "@/components/ui/TileIcon";
import { Chip } from "@/components/ui/Chip";
import { SearchField } from "@/components/ui/SearchField";
import { LocationPill } from "@/components/ui/LocationPill";

/** Figma "Search" column of 01 Home: 490 px wide on desktop, full width on phone, gap 20. */
export function HomeSearch({ lang }: { lang: Lang }) {
  return (
    <div className="flex w-full shrink-0 flex-col items-start gap-5 desktop:w-[490px]">
      <TileIcon icon="landmark" size={56} />

      <h1 className="t-h2 w-full text-ink desktop:t-display">{home.title[lang]}</h1>

      <p className="t-body w-full text-body">{home.intro[lang]}</p>

      {/* Search with location — stacked on phone, one row on desktop (gap 8) */}
      <div className="flex w-full flex-col items-start gap-2 desktop:flex-row desktop:items-center">
        <LocationPill lang={lang} />
        <SearchField
          placeholder={site.searchPlaceholder[lang]}
          label={site.searchLabel[lang]}
          className="w-full desktop:w-auto desktop:min-w-px desktop:flex-1"
        />
      </div>

      {/* Try: suggestion chips */}
      <div className="flex w-full flex-wrap content-center items-center gap-2">
        <p className="t-body whitespace-nowrap text-muted">{home.tryLabel[lang]}</p>
        {home.suggestions.map((s) => (
          <Chip key={s.href} href={s.href}>
            {s.label[lang]}
          </Chip>
        ))}
      </div>

      <Link
        href={routes.browse}
        className="t-strong whitespace-nowrap text-label focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
      >
        {home.browseLink[lang]}
      </Link>

      <p className="t-caption w-full text-muted">{home.pilotNote[lang]}</p>
    </div>
  );
}
