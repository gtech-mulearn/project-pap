import Link from "next/link";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ROW } from "./SearchSuggestions";
import type { LocationResultProps } from "./search.types";

/** Wards are a few hundred metres wide: a position less exact than this may be in the next one. */
const EXACT_METRES = 100;

function problem(error: Error | GeolocationPositionError) {
  if (!(error instanceof GeolocationPositionError)) return "locate.failed";
  return error.code === error.PERMISSION_DENIED ? "locate.denied" : "locate.unavailable";
}

/** "250 metres", "5 kilometres", in the reader's language. */
function distance(metres: number, lang: LocationResultProps["lang"]) {
  const [value, unit] = metres < 1000 ? [metres, "meter"] : [metres / 1000, "kilometer"];
  return new Intl.NumberFormat(`${lang}-IN`, { style: "unit", unit, unitDisplay: "long", maximumFractionDigits: 0 }).format(value);
}

/** Under the Home search box after "use my location": the places the reader is in, from the state to the ward, or why not. */
export function LocationResult({ lang, location: { isPending, error, data } }: LocationResultProps) {
  if (isPending) {
    return (
      <div role="status" className={cn(ROW, "flex flex-col gap-1.5 text-row-meta text-muted-foreground")}>
        <p>{t(lang, "locate.loading")}</p>
        {/* Shown while the browser asks: the reader knows it before allowing. */}
        <p>{t(lang, "locate.privacy")}</p>
      </div>
    );
  }
  if (error) return <p role="alert" className={cn(ROW, "text-row-meta text-destructive")}>{t(lang, problem(error))}</p>;
  if (!data) return null;

  const { steps: [district, seat, body, ward], accuracy } = data;
  const rough = accuracy > EXACT_METRES && <p className="text-row-meta">{t(lang, "locate.rough", { distance: distance(accuracy, lang) })}</p>;
  if (!seat) {
    return (
      <div role="status" className={cn(ROW, "flex flex-col gap-1.5")}>
        <p className="text-row-meta">{t(lang, "locate.outside")}</p>
        {rough}
      </div>
    );
  }

  const rows = [
    { label: t(lang, "locate.state"), name: t(lang, "place.kerala"), path: null },
    { label: t(lang, "district.kind"), name: district.name[lang], path: district.path },
    { label: t(lang, "panel.lokSabha"), name: district.name[lang], path: routes.place("ernakulam-lok-sabha") },
    { label: t(lang, "place.meta.assembly"), name: seat.name[lang], path: seat.path },
    ...(body ? [{ label: t(lang, "locate.localBody"), name: body.name[lang], path: body.path }] : []),
    ...(ward ? [{ label: t(lang, "locate.ward"), name: ward.name[lang], path: ward.path }] : []),
  ];
  return (
    <section aria-label={t(lang, "locate.title")} className="flex flex-col gap-1.5">
      <p role="status" className="text-row-title">{t(lang, "locate.title")}</p>
      <ul className="flex flex-col gap-1.5">
        {rows.map(({ label, name, path }) => {
          const row = (
            <>
              <b className="min-w-0 text-row-title">{name}</b>
              <span className="max-w-[55%] text-right text-row-meta text-muted-foreground">{label}</span>
            </>
          );
          const look = cn("flex items-start justify-between gap-4", ROW);
          return (
            <li key={label}>
              {/* No prefetch: the server must not learn the ward before its page is opened (reading the shapes tells it the local body). */}
              {path ? <Link href={localePath(lang, path)} prefetch={false} className={cn(look, "hover:bg-accent focus-visible:focus-ring")}>{row}</Link> : <div className={look}>{row}</div>}
            </li>
          );
        })}
      </ul>
      {!ward && <p className="text-row-meta">{t(lang, "locate.noWard")}</p>}
      {rough}
      <p className="text-row-meta text-muted-foreground">{t(lang, "locate.provisional")}</p>
      <p className="text-row-meta text-muted-foreground">{t(lang, "locate.privacy")}</p>
    </section>
  );
}
