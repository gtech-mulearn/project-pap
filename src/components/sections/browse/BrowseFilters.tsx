"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { CaretIcon } from "@/components/icons";
import { Button, Label, inputVariants } from "@/components/ui";
import type { Category, Filter, FilterOption } from "@/lib/browse";
import { localePath, t, type Lang, type MessageKey } from "@/lib/i18n";
import { routes, withQuery } from "@/lib/routes";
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

/** `all`: the option for "not filtered". */
type Field = { name: string; value: string; options: FilterOption[]; label: string; all: string };

/**
 * A list's filters. Native selects: a phone shows its own picker, and the keyboard works. Filters left at "All" stay out
 * of the address. One row on desktop, two columns on a tablet, stacked on a phone. `path`: the list's own address.
 */
export function FilterForm({ lang, path, category, fields }: { lang: Lang; path: string; category?: Category; fields: Field[] }) {
  const router = useRouter();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const chosen = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    router.push(localePath(lang, withQuery(path, chosen)));
  };

  return (
    <form
      action={localePath(lang, path)}
      onSubmit={submit}
      aria-label={t(lang, "browse.filters")}
      className="mt-6 grid items-end gap-3.5 border-b border-line pb-6 min-[560px]:max-desk:grid-cols-2 desk:flex"
    >
      {category && <input type="hidden" name="category" value={category} />}
      {fields.map(({ name, value, options, label, all }) => (
        <div key={name} className="min-w-0 desk:max-w-90 desk:flex-1">
          <Label htmlFor={`browse-${name}`} className="mb-2 text-chip font-bold">
            {label}
          </Label>
          <div className="relative">
            <select id={`browse-${name}`} name={name} defaultValue={value} className={cn(inputVariants(), "cursor-pointer appearance-none truncate pr-9 hover:bg-accent focus-visible:focus-ring")}>
              <option value="">{all}</option>
              <Options options={options} lang={lang} />
            </select>
            <CaretIcon className="pointer-events-none absolute top-1/2 right-4 w-2.5 -translate-y-1/2" />
          </div>
        </div>
      ))}
      <Button type="submit" className="max-desk:w-full">
        {t(lang, "browse.apply")}
      </Button>
    </form>
  );
}

/** The filters of one Browse category. */
export function BrowseFilters({ lang, category, filters }: { lang: Lang; category: Category; filters: Filter[] }) {
  const fields = filters.map((filter) => ({
    ...filter,
    label: t(lang, filter.name === "year" && category === "money" ? "browse.fy" : `browse.${filter.name}`),
    all: t(lang, (filter.name === "year" && category === "people" ? "browse.now" : `browse.all_${filter.name}`) as MessageKey),
  }));
  return <FilterForm lang={lang} path={routes.browse()} category={category} fields={fields} />;
}
