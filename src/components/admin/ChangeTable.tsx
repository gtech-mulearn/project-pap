import Link from "next/link";
import { consoleRoutes } from "@/lib/routes";
import { formText, isoToDmy } from "@/lib/staff/client";
import { DataTable } from "./DataTable";
import type { Change } from "./liveData";

const shown = (value: unknown, label?: string | null) => {
  const text = label ?? isoToDmy(formText(value));
  return text === "" ? <span className="text-muted-foreground">Empty</span> : text;
};

/** What a row of an import changes, the value now beside the value coming in. */
export function ChangeTable({ changes, caption, isNew, incoming = "In the file" }: { changes: Change[]; caption: string; isNew?: boolean; incoming?: string }) {
  if (changes.length === 0) return null;
  return (
    <DataTable>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Field</th>
          {!isNew && <th scope="col">In PAP now</th>}
          <th scope="col">{incoming}</th>
        </tr>
      </thead>
      <tbody>
        {changes.map((c, i) => (
          <tr key={i} className="align-top">
            <th scope="row">
              {c.label}
              {c.record?.label && (
                <span className="block text-row-meta text-muted-foreground">
                  {c.record.kind_label}: {c.record.id && c.label !== "New record" ? <Link className="underline" href={consoleRoutes.record(c.record.id)} target="_blank" rel="noreferrer">{c.record.label}</Link> : c.record.label}
                </span>
              )}
            </th>
            {!isNew && <td className="break-words text-muted-foreground">{shown(c.before, c.before_label)}</td>}
            <td className="break-words">
              {c.label === "New record" ? "Added" : <strong>{shown(c.after, c.after_label)}</strong>}
              {c.note && <span className="block text-row-meta text-muted-foreground">{c.note}</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  );
}
