import Link from "next/link";
import { CaretIcon } from "@/components/icons";
import { PageCrumbs } from "@/components/navigation";
import { PlaceFootnote } from "@/components/sections/places";
import { Button, Label, inputVariants } from "@/components/ui";
import { CHANGE_KINDS } from "@/data/change-labels";
import { formatCount } from "@/lib/api/format";
import { changesHref, fieldLabel, fieldLang, isAboutCases, isCase, kindLabel, officeOf, textParts, valueText, writtenIn, type ChangeRow, type ChangesFilters, type ChangesPage, type RecordNames } from "@/lib/changes";
import { formatDate } from "@/lib/dates";
import { localePath, t, type Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const link = "underline underline-offset-4 hover:text-emphasis";

export function Select({ name, label, value, options }: { name: string; label: string; value: string; options: [value: string, label: string][] }) {
  return (
    <div className="min-w-0 desk:max-w-90 desk:flex-1">
      <Label htmlFor={`changes-${name}`} className="mb-2 text-chip font-bold">
        {label}
      </Label>
      <div className="relative">
        <select id={`changes-${name}`} name={name} defaultValue={value} className={cn(inputVariants(), "cursor-pointer appearance-none truncate pr-9 hover:bg-accent focus-visible:focus-ring")}>
          {options.map(([option, text]) => (
            <option key={option} value={option}>
              {text}
            </option>
          ))}
        </select>
        <CaretIcon className="pointer-events-none absolute top-1/2 right-4 w-2.5 -translate-y-1/2" />
      </div>
    </div>
  );
}

/** A plain GET form. One record has one kind, so its list offers only the corrections. */
function Filters({ lang, filters }: { lang: Lang; filters: ChangesFilters }) {
  return (
    <form
      action={localePath(lang, routes.changes())}
      aria-label={t(lang, "browse.filters")}
      className="mt-6 grid items-end gap-3.5 border-b border-line pb-6 min-[560px]:max-desk:grid-cols-2 desk:flex"
    >
      {filters.id ? (
        <input type="hidden" name="id" value={filters.id} />
      ) : (
        <Select
          name="type"
          label={t(lang, "changes.kind")}
          value={filters.type}
          options={[["", t(lang, "changes.all_kinds")], ...Object.entries(CHANGE_KINDS).map(([kind, label]): [string, string] => [kind, label[lang]])]}
        />
      )}
      <Select
        name="corrections"
        label={t(lang, "changes.show")}
        value={filters.corrections ? "true" : ""}
        options={[["", t(lang, "changes.all")], ["true", t(lang, "changes.corrections")]]}
      />
      <Button type="submit" className="max-desk:w-full">
        {t(lang, "browse.apply")}
      </Button>
    </form>
  );
}

function Value({ label, text, textLang, missing }: { label: string; text: string | null; textLang?: Lang; missing: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-row-meta text-copy">{label}</dt>
      <dd lang={text === null ? undefined : textLang} className={cn("wrap-anywhere", text !== null && "font-bold")}>
        {text ?? missing}
      </dd>
    </div>
  );
}

/** A text in the page's language or the other one, which a screen reader must know. */
function Words({ lang, text, textLang }: { lang: Lang; text: string; textLang?: Lang }) {
  return textLang && textLang !== lang ? <span lang={textLang}>{text}</span> : text;
}

/** Whose change it is: the record's own or its owner's name, after the office for a term ("Vice president, Alangad"). */
function RecordTitle({ lang, row: { change, record } }: { lang: Lang; row: ChangeRow }) {
  const office = officeOf(change)?.[lang];
  const name = record?.name?.[lang];
  const title = (
    <>
      {office && <Words lang={lang} text={office} textLang={writtenIn(office)} />}
      {office && name && ", "}
      {name || (!office && t(lang, "changes.open_record"))}
    </>
  );
  if (!record) return title;
  return (
    <Link href={localePath(lang, record.href)} prefetch={false} className={link}>
      {title}
    </Link>
  );
}

const hasTitle = ({ change, record }: ChangeRow) => !!record || !!officeOf(change);

function Row({ lang, row, names, single }: { lang: Lang; row: ChangeRow; names: RecordNames; single: boolean }) {
  const { change } = row;
  const { field, old_value, new_value, reason, source } = change;
  const label = fieldLabel(field, lang);
  // The log also lists a value that a newer source repeats.
  const repeated = old_value !== null && JSON.stringify(old_value) === JSON.stringify(new_value);
  const why = reason?.[lang] ?? reason?.en;
  const whyLang = reason?.[lang] ? lang : "en";
  const textLang = fieldLang(field);
  // A case always says whose it is, also on its own page of changes.
  const titled = !single || isCase(change);
  const kind = kindLabel(change.type)[lang];
  // A record with no name here, such as an election, has its kind in the heading instead of above it.
  const kindInTitle = titled && !hasTitle(row);
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-md border-2 border-border bg-card p-4 text-body desk:p-5">
      <p className="text-row-meta text-copy">
        {!kindInTitle && `${kind} · `}
        {formatDate(change.changed_at, lang)}
      </p>
      <h3 className="font-bold wrap-anywhere">
        {titled && (
          <>
            {kindInTitle ? kind : <RecordTitle lang={lang} row={row} />}
            {" · "}
          </>
        )}
        {label}
      </h3>
      {isAboutCases(change) && <p className="text-row-meta text-copy">{t(lang, "records.declaration.casesNote")}</p>}
      <dl className={cn("grid gap-3", !repeated && "min-[560px]:grid-cols-2")}>
        {!repeated && <Value label={t(lang, "changes.old")} text={valueText(field, old_value, lang, names)} textLang={textLang} missing={t(lang, "changes.no_old")} />}
        <Value label={t(lang, repeated ? "changes.value" : "changes.new")} text={valueText(field, new_value, lang, names)} textLang={textLang} missing={t(lang, "changes.no_new")} />
      </dl>
      {repeated && <p className="text-row-meta text-copy">{t(lang, "changes.repeated")}</p>}
      {why && (
        <p className="text-row-meta wrap-anywhere">
          {t(lang, "changes.reason")}:{" "}
          <span lang={whyLang === lang ? undefined : whyLang}>
            {textParts(why, lang, names).map((part, i) => (
              <Words key={i} lang={whyLang} text={part.text} textLang={part.nameLang} />
            ))}
          </span>
        </p>
      )}
      {source && (
        <Link
          href={localePath(lang, routes.record(source))}
          prefetch={false}
          aria-label={`${t(lang, "records.source")}: ${label}`}
          className={cn("w-fit py-1 text-row-meta", link)}
        >
          {t(lang, "records.source")}
        </Link>
      )}
    </li>
  );
}

/** What changed, route /changes (#114; no Figma frame, so it follows Browse): each published value, newest first, 20 a page. */
export function ChangesView({ lang, page }: { lang: Lang; page: ChangesPage }) {
  const { filters, rows, names, leftOut, total, next } = page;
  const first = filters.id ? rows[0] : undefined;
  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-12">
      <PageCrumbs lang={lang} crumbs={[{ label: t(lang, "records.home"), href: localePath(lang, "/") }, { label: t(lang, "changes.title") }]} />
      <h1 className="mt-4 text-list-title-phone leading-tight font-bold desk:text-list-title">{t(lang, "changes.title")}</h1>
      <p className="mt-1 text-body text-muted-foreground">{t(lang, "changes.lead")}</p>
      {filters.id && (
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-body font-bold wrap-anywhere">
          {first && hasTitle(first) && (
            <span>
              <RecordTitle lang={lang} row={first} />
            </span>
          )}
          <Link href={localePath(lang, routes.changes())} prefetch={false} className={link}>
            {t(lang, "changes.every_record")}
          </Link>
        </p>
      )}

      {/* key: the selects start from the new address after Back or another page. */}
      <Filters key={changesHref(filters)} lang={lang} filters={filters} />

      <section aria-labelledby="changes-list" className="mt-6">
        <h2 id="changes-list" className="text-section-title">
          {t(lang, filters.corrections ? "changes.corrections" : "changes.all")}
        </h2>
        <p className="mt-1 text-row-meta font-bold">{t(lang, "changes.count", { count: formatCount(total) })}</p>
        {leftOut > 0 && <p className="mt-4 border-2 border-dashed border-border bg-card px-6 py-5.5 text-body">{t(lang, "changes.left_out")}</p>}
        {rows.length > 0 && (
          <ul className="mt-4 grid gap-2.5">
            {rows.map((row) => (
              <Row key={row.change.claim_id} lang={lang} row={row} names={names} single={!!filters.id} />
            ))}
          </ul>
        )}
        {rows.length === 0 && leftOut === 0 && (
          <p className="mt-4 border-2 border-dashed border-border bg-card px-6 py-5.5 text-body">{t(lang, "changes.none")}</p>
        )}
      </section>

      {/* The log pages by "after this change", so there is a way on and a way back to the start, and no page numbers. */}
      {(filters.after || next) && (
        <nav aria-label={t(lang, "browse.pages")} className="mt-6 flex flex-wrap items-center gap-3">
          {filters.after && (
            <Button asChild variant="outline">
              <Link href={localePath(lang, changesHref({ ...filters, after: "" }))} prefetch={false}>
                {t(lang, "changes.newest")}
              </Link>
            </Button>
          )}
          {next && (
            <Button asChild variant="outline">
              <Link href={localePath(lang, changesHref({ ...filters, after: next }))} prefetch={false}>
                {t(lang, "browse.next")}
              </Link>
            </Button>
          )}
        </nav>
      )}

      <PlaceFootnote lang={lang} />
    </div>
  );
}
