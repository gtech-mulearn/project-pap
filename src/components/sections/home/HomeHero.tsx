import { BounceLetters } from "@/components/effects";
import { MyArea } from "@/components/my-area";
import { SearchBox } from "@/components/search";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { HomeHeroProps } from "./home.types";

/** Figma V6/Home hero (583:16920): title, lead, search. */
export function HomeHero({ lang }: HomeHeroProps) {
  const examples = [
    t(lang, "search.example.kochiCorporation"),
    t(lang, "search.example.whoIsYourMp"),
    t(lang, "search.example.whoIsYourMla"),
    t(lang, "search.example.drinkingWaterPipeline"),
  ];

  return (
    <section className="flex flex-col">
      <BounceLetters
        as="h1"
        text={t(lang, "home.title")}
        className={cn(
          lang === "en"
            ? "text-home-title-phone desk:text-home-title"
            : "text-home-title-phone desk:text-ml-title",
        )}
      />
      <p className={cn("mt-4 max-w-112 text-copy desk:mt-5", lang === "en" ? "text-lead" : "text-ml-body")}>
        {t(lang, "home.lead")}
      </p>
      <SearchBox lang={lang} examples={examples} suggest className="mt-5" />
      <MyArea lang={lang} />
    </section>
  );
}
