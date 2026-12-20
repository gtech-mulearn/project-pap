"use client";

import { useQuery } from "@tanstack/react-query";
import { useDeferredValue } from "react";
import { formatPaise } from "@/lib/api/format";
import { staff, type FieldSpec } from "@/lib/staff/client";
import { codeLabel, kindLabel } from "./catalogue";
import { Labelled, inputClass, useKinds } from "./parts";

/** What each value type expects (§29 "Value types"). */
function typeHint(field: FieldSpec, raw: string, kindName: (code: string) => string): string | undefined {
  switch (field.type) {
    case "paise": {
      const n = Number(raw);
      return `In paise, as a whole number (₹1 = 100 paise; ₹35 lakh = 350000000)${raw && /^\d+$/.test(raw) && Number.isSafeInteger(n) ? ` · ${formatPaise(n, "en")}` : ""}`;
    }
    case "text":
      return field.language === "ml" ? "In Malayalam script." : undefined;
    case "ref":
      return `Type 2 or more letters to search for a ${(field.targets ?? []).map(kindName).join(" or ") || "record"}, then pick it; or paste its ID${field.literals?.length ? `. Also accepted: ${field.literals.join(", ")}` : ""}.`;
    case "date":
      return undefined;
    case "year":
      return "Four digits, such as 2026.";
    default:
      return undefined;
  }
}

/** One field of a kind as a form control. `value` is the form's text; parseValue (lib/staff/client) reads it. */
export function FieldInput({
  field,
  value,
  onChange,
  error,
  idPrefix,
}: {
  field: FieldSpec;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  idPrefix: string;
}) {
  const kinds = useKinds();
  const id = `${idPrefix}-${field.key}`;
  const label = (
    <>
      {field.label}
      {field.required && <span className="ml-2 text-row-meta font-normal text-destructive">Required</span>}
    </>
  );
  const common = {
    id,
    "aria-invalid": !!error,
    "aria-required": field.required || undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    className: inputClass,
  };

  let control: React.ReactNode;
  if (field.type === "code") {
    control = (
      <select {...common} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {(field.codes ?? []).map((c) => (
          <option key={c} value={c}>
            {codeLabel(c)}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "bool") {
    control = (
      <select {...common} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    );
  } else if (field.type === "ref") {
    control = <RefInput common={common} field={field} value={value} onChange={onChange} />;
  } else {
    const numeric = ["paise", "whole", "year", "number"].includes(field.type);
    control = (
      <input
        {...common}
        type={field.type === "date" ? "date" : "text"}
        inputMode={numeric ? "numeric" : undefined}
        lang={field.language}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  return (
    <Labelled id={id} label={label} hint={typeHint(field, value.trim(), (code) => kindLabel(kinds.data, code))} error={error}>
      {control}
    </Labelled>
  );
}

/** A reference: the ID typed, with suggestions from GET /kinds/{target}/records?q= for each target kind. */
function RefInput({
  common,
  field,
  value,
  onChange,
}: {
  common: { id: string; className: string; "aria-invalid": boolean; "aria-required"?: boolean; "aria-describedby"?: string };
  field: FieldSpec;
  value: string;
  onChange: (v: string) => void;
}) {
  const q = useDeferredValue(value.trim());
  const targets = field.targets ?? [];
  const found = useQuery({
    queryKey: ["staff", "ref", targets, q],
    enabled: q.length >= 2,
    staleTime: 60_000,
    queryFn: async () =>
      (
        await Promise.all(
          targets.map((t) =>
            staff<{ records: { id: string; title: string | null; withdrawn: boolean }[] }>(`kinds/${encodeURIComponent(t)}/records?q=${encodeURIComponent(q)}`)
              .then((r) => r.records.filter((rec) => !rec.withdrawn))
              .catch(() => []),
          ),
        )
      ).flat(),
  });
  const listId = `${common.id}-options`;
  return (
    <>
      <input {...common} list={listId} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      <datalist id={listId}>
        {(field.literals ?? []).map((l) => (
          <option key={l} value={l} />
        ))}
        {(found.data ?? []).map((r) => (
          <option key={r.id} value={r.id} label={r.title ?? r.id} />
        ))}
      </datalist>
    </>
  );
}
