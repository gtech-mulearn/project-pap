"use client";

import { formatPaise } from "@/lib/api/format";
import { parseValue, rupeesToPaise, staff, type FieldSpec } from "@/lib/staff/client";
import { codeLabel, kindLabel } from "./catalogue";
import { codesFor, fieldHint } from "./hints";
import { Labelled, inputClass, searchRecords, useKinds, useRecordTitle } from "./parts";
import { SearchSelect, type Option } from "./SearchSelect";

/** The help under a field: what the value type expects (§29 "Value types"). */
function typeHint(field: FieldSpec, raw: string): string | undefined {
  switch (field.type) {
    case "paise": {
      const paise = parseValue(field, rupeesToPaise(raw));
      const words = typeof paise.value === "number" && Number.isSafeInteger(paise.value) ? ` · ${formatPaise(paise.value, "en")}` : "";
      return `In rupees, figures only (1,20,00,000 or 1200000.50), not words such as "35 lakh"${words}`;
    }
    case "text":
      return field.language === "ml" ? "In Malayalam script." : undefined;
    case "date":
      return "Pick the date, or type it as day, month, year.";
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
  error,
  idPrefix,
}: {
  kind: string;
  field: FieldSpec;
  value: string;
  values?: Record<string, string>;
  onChange: (v: string) => void;
  error?: string;
  idPrefix: string;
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
  const described = error ? `${id}-error` : undefined;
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
      <select {...common} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose yes or no</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    );
  } else if (field.type === "ref") {
    control = <RefInput id={id} field={field} value={value} values={values} onChange={onChange} invalid={!!error} describedBy={described} kindName={(c) => kindLabel(kinds.data, c)} />;
  } else {
    const numeric = ["whole", "year"].includes(field.type);
    control = (
      <input
        {...common}
        type={field.type === "date" ? "date" : field.type === "url" ? "url" : "text"}
        inputMode={field.type === "paise" || field.type === "number" ? "decimal" : numeric ? "numeric" : undefined}
        lang={field.language}
        placeholder={placeholder ?? (field.type === "paise" ? "1,20,00,000" : undefined)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  const help = [...new Set([field.help ?? hint.help, typeHint(field, value.trim())].filter(Boolean))].join(" ");
  return (
    <Labelled id={id} label={label} hint={help || undefined} error={error}>
      {control}
    </Labelled>
  );
}

/** A link to another record: search by name and pick it (no ID typed, N40). Words the API also accepts (literals) are offered too. */
function RefInput({
  id,
  field,
  value,
  values,
  onChange,
  invalid,
  describedBy,
  kindName,
}: {
  id: string;
  field: FieldSpec;
  value: string;
  values: Record<string, string>;
  onChange: (v: string) => void;
  invalid: boolean;
  describedBy?: string;
  kindName: (code: string) => string;
}) {
  const targets = field.targets ?? [];
  const literals = field.literals ?? [];
  const isLiteral = literals.includes(value);
  const title = useRecordTitle(value && !isLiteral ? value : undefined);
  const names = targets.map(kindName).join(" or ").toLowerCase() || "record";
  // A party position's role must be one of the same party's roles (A21): offer only those once the party is picked.
  const party = field.key === "party_role_id" ? values.party_id : "";
  return (
    <SearchSelect
      id={id}
      value={value}
      selectedLabel={isLiteral ? codeLabel(value) : title}
      onChange={onChange}
      invalid={invalid}
      describedBy={describedBy}
      placeholder={`Search a ${names} by name`}
      searchKey={[targets, party]}
      search={async (q) => [
        ...literals.filter((l) => codeLabel(l).toLowerCase().includes(q.toLowerCase())).map((l) => ({ value: l, label: codeLabel(l) })),
        ...(await (party ? partyRoles(party, q) : searchRecords(targets, q, kindName))),
      ]}
    />
  );
}

/** One party's roles (GET /options/party_role?party_id=, A10: any field key filters the options). */
async function partyRoles(party: string, q: string): Promise<Option[]> {
  const params = new URLSearchParams({ party_id: party, ...(q && { q }) });
  const r = await staff<{ options: { id: string; label: string | null; detail: string | null }[] }>(`options/party_role?${params}`).catch(() => ({ options: [] }));
  return r.options.map((o) => ({ value: o.id, label: o.label ?? o.id, hint: o.detail ?? undefined }));
}
