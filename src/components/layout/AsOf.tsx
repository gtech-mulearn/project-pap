import { formatDate } from "@/lib/dates";
import { t, type Lang } from "@/lib/i18n";

/** The last line of a page with API data: the date its records were read. Nothing when the page read none. */
export function AsOf({ lang, date }: { lang: Lang; date: string | undefined }) {
  if (!date) return null;
  return (
    <p className="mx-auto mt-4 box-content max-w-page px-5 text-note text-copy desk:px-4">
      {t(lang, "footer.asOf", { date: formatDate(date, lang) })}
    </p>
  );
}
