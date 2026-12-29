"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { CaretIcon } from "@/components/icons";
import { Button, Label, inputVariants } from "@/components/ui";
import type { Category, Filter, FilterOption } from "@/lib/browse";
import { localePath, t, type Lang, type MessageKey } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const optionText = (options: FilterOption[], lang: Lang) =>
  options.map((o) => (
    <option key={o.value} value={o.value}>
      {o.label[lang]}
    </option>
  ));

/** The options, under their group's name when they have one (places: Lok Sabha, Assembly, local bodies). */
function Options({ options, lang }: { options: FilterOption[]; lang: Lang }) {
  const groups = [...new Set(options.map((o) => o.group))];
  return groups.map((group) =>
    group ? (
      <optgroup key={group.en} label={group[lang]}>
        {optionText(options.filter((o) => o.group === group), lang)}
      </optgroup>
    ) : (
      optionText(options.filter((o) => !o.group), lang)
    ),
  );
}

/**
 * The filters of one Browse category. Native selects: a phone shows its own picker, and the keyboard works. Filters left
 * at "All" stay out of the address.
 */
export function BrowseFilters({ lang, category, filters }: { lang: Lang; category: Category; filters: Filter[] }) {
  const router = useRouter();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const chosen = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    router.push(localePath(lang, routes.browse(chosen)));
  };

  return (
    <form
      action={localePath(lang, routes.browse())}
      onSubmit={submit}
      aria-label={t(lang, "browse.filters")}
      className="mt-6 grid items-end gap-3.5 sm:grid-cols-2 desk:grid-cols-4"
    >
      <input type="hidden" name="category" value={category} />
      {filters.map(({ name, value, options }) => (
        <div key={name} className="min-w-0">
          <Label htmlFor={`browse-${name}`} className="mb-1.5 text-chip">
            {t(lang, name === "year" && category === "money" ? "browse.fy" : `browse.${name}`)}
          </Label>
          <div className="relative">
            <select id={`browse-${name}`} name={name} defaultValue={value} className={cn(inputVariants(), "appearance-none truncate pr-9")}>
              <option value="">{t(lang, (name === "year" && category === "people" ? "browse.now" : `browse.all_${name}`) as MessageKey)}</option>
              <Options options={options} lang={lang} />
            </select>
            <CaretIcon className="pointer-events-none absolute top-1/2 right-4 w-2.5 -translate-y-1/2" />
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="submit">{t(lang, "browse.apply")}</Button>
        {filters.some((f) => f.value) && (
          <Link href={localePath(lang, routes.browse({ category }))} className="text-row-meta font-bold underline underline-offset-4">
            {t(lang, "browse.clear")}
          </Link>
        )}
      </div>
    </form>
  );
}
