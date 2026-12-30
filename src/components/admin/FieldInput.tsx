"use client";

import Link from "next/link";
import { formatCount } from "@/lib/api/format";
import { consoleRoutes } from "@/lib/routes";
import { parseValue, rupeesToPaise, type FieldSpec } from "@/lib/staff/client";
import { addedOnOwnPage, codeLabel, kindLabel } from "./catalogue";
import { codesFor, fieldHint, narrowFor } from "./hints";
import { DateInput } from "./DateInput";
import { Labelled, describedBy as describedByIds, inputClass, searchRecords, useKinds, useRecordTitle } from "./parts";
import { SearchSelect } from "./SearchSelect";

/** An amount in words, as staff say it: 12000000000 paise → "12 crore rupees", 350000 → "3,500 rupees". */
export function amountWords(paise: number): string {
  const rupees = paise / 100;
  const n = (v: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(v);
  if (Math.abs(rupees) >= 1e7) return `${n(rupees / 1e7)} crore rupees`;
  if (Math.abs(rupees) >= 1e5) return `${n(rupees / 1e5)} lakh rupees`;
  return `${n(rupees)} rupees`;
}

/** A valid amount with Indian grouping, as the box shows it after you leave it: 12000000 → "1,20,00,000". */
export const groupRupees = (raw: string) => {
  const paise = parseValue({ key: "", type: "paise", label: "", required: false }, rupeesToPaise(raw)).value;
  return typeof paise === "number" ? (paise % 100 ? new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2 }).format(paise / 100) : formatCount(paise / 100)) : raw;
};

/** The help under a field: what the value type expects (§29 "Value types"). */
function typeHint(field: FieldSpec, raw: string): string | undefined {
  switch (field.type) {
    case "paise": {
      const paise = parseValue(field, rupeesToPaise(raw));
      const words = typeof paise.value === "number" && Number.isSafeInteger(paise.value) ? ` · ${amountWords(paise.value)}` : "";
      return `In rupees, figures only (1,20,00,000 or 1200000.50), not words such as "35 lakh"${words}`;
    }
    case "text":
      return field.language === "ml" ? "In Malayalam script." : undefined;
    case "date":
      return "Day, month, year: 31-03-2026.";
    case "year":
      return "Four digits, such as 2026.";
    default:
      return undefined;
  }
}

/** A code's readable label: the server's (GET /kinds `options`) first, else the console's own. */
export const optionLabel = (field: FieldSpec | undefined, code: string) => field?.options?.find((o) => o.code === code)?.label ?? codeLabel(code);

/**
 * One field of a kind as a form control (admin notes N13, N40): list values and links to other records are
 * searchable drop-downs of readable labels; typed fields carry a placeholder example and help, the server's
 * (GET /kinds) first and the console's hints.ts where the server gives none. `value` is the form's
 * text (rupees for an amount); RecordForm reads it with parseValue. `values` is the whole form, for hints that depend
 * on another field.
 */
export function FieldInput({
  kind,
  field,
  value,
  values = {},
  onChange,
  onBlur,
  error,
  idPrefix,
  filter = false,
}: {
  kind: string;
  field: FieldSpec;
  value: string;
  values?: Record<string, string>;
  onChange: (v: string) => void;
  /** Leaving a typed field: the form checks it then (N15). */
  onBlur?: () => void;
  error?: string;
  idPrefix: string;
  /** A filter, not a form: no "Not in the list? Add…" link. */
  filter?: boolean;
}) {
  const kinds = useKinds();
  const id = `${idPrefix}-${field.key}`;
  const hint = fieldHint(kind, field.key);
  const placeholder = field.placeholder ?? (typeof hint.placeholder === "function" ? hint.placeholder(values) : hint.placeholder);
  const label = (
    <>
      {field.type === "paise" ? `${field.label.replace(/\s*\(?in paise\)?|\s*\(paise\)/i, "")} (₹)` : field.label}
      {field.required && <span className="ml-2 text-row-meta font-normal text-destructive">Required</span>}
    </>
  );
  const help = [...new Set([field.help ?? hint.help, typeHint(field, value.trim())].filter(Boolean))].join(" ");
  const described = describedByIds(id, help, error);
  const common = { id, "aria-invalid": !!error, "aria-required": field.required || undefined, "aria-describedby": described, className: inputClass };

  let control: React.ReactNode;
  if (field.type === "code") {
    control = (
      <SearchSelect
        id={id}
        value={value}
        onChange={onChange}
        invalid={!!error}
        describedBy={described}
        options={codesFor(kind, field.key, field.codes ?? [], values).map((c) => ({ value: c, label: optionLabel(field, c) }))}
      />
    );
  } else if (field.type === "bool") {
    control = (
      <SearchSelect
        id={id}
        value={value}
        onChange={onChange}
        invalid={!!error}
        describedBy={described}
        options={[
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ]}
      />
    );
  } else if (field.type === "ref") {
    control = <RefInput id={id} kind={kind} field={field} value={value} values={values} onChange={onChange} invalid={!!error} describedBy={described} kindName={(c) => kindLabel(kinds.data, c)} asFilter={filter} />;
  } else if (field.type === "date") {
    control = <DateInput {...common} placeholder={placeholder ?? "31-03-2026"} value={value} onChange={onChange} onBlur={onBlur} />;
  } else {
    const numeric = ["whole", "year"].includes(field.type);
    control = (
      <input
        {...common}
        type={field.type === "url" ? "url" : "text"}
        inputMode={field.type === "paise" || field.type === "number" ? "decimal" : numeric ? "numeric" : undefined}
        lang={field.language}
        placeholder={placeholder ?? (field.type === "paise" ? "1,20,00,000" : undefined)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
    );
  }

  return (
    <Labelled id={id} label={label} hint={help || undefined} error={error}>
      {control}
    </Labelled>
  );
}

/**
 * A link to another record: search by name and pick it (no ID typed, N40). Words the API also accepts (literals) are
 * offered too. The choices narrow to what fits the rest of the form (hints.ts narrowFor). When the record is not there
 * yet, a link adds it in a new tab (D11), so this form is kept.
 */
function RefInput({
  id,
  kind,
  field,
  value,
  values,
  onChange,
  invalid,
  describedBy,
  kindName,
  asFilter,
}: {
  id: string;
  kind: string;
  field: FieldSpec;
  value: string;
  values: Record<string, string>;
  onChange: (v: string) => void;
  invalid: boolean;
  describedBy?: string;
  kindName: (code: string) => string;
  asFilter: boolean;
}) {
  const targets = field.targets ?? [];
  const literals = field.literals ?? [];
  const isLiteral = literals.includes(value);
  const title = useRecordTitle(value && !isLiteral ? value : undefined);
  const names = targets.map(kindName).join(" or ").toLowerCase() || "record";
  const filter = narrowFor(kind, field.key, values) ?? {};
  const addable = !asFilter && targets.length === 1 && addedOnOwnPage(targets[0]);
  return (
    <div className="flex flex-col gap-1">
      <SearchSelect
        id={id}
        value={value}
        selectedLabel={isLiteral ? codeLabel(value) : title}
        onChange={onChange}
        invalid={invalid}
        describedBy={describedBy}
        placeholder={`Search a ${names} by name`}
        searchKey={[targets, filter]}
        search={async (q) => [
          ...literals.filter((l) => codeLabel(l).toLowerCase().includes(q.toLowerCase())).map((l) => ({ value: l, label: codeLabel(l) })),
          ...(await searchRecords(targets, q, kindName, filter)),
        ]}
      />
      {addable && (
        <span className="text-row-meta text-muted-foreground">
          Not in the list?{" "}
          <Link className="underline" href={consoleRoutes.create(targets[0])} target="_blank" rel="noreferrer">
            Add the {names} (new tab)
          </Link>
          , then search again.
        </span>
      )}
    </div>
  );
}
