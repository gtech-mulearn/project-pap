import { formatPaise } from "@/lib/api/format";
import { formatDate } from "@/lib/dates";
import { formText, type FieldSpec } from "@/lib/staff/client";
import { codeLabel } from "./catalogue";

/** A stored value as read: codes and yes/no in words, dates in words, amounts to the exact rupee with lakh or crore beside them. */
export function shownText(field: FieldSpec, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (field.type === "code" && typeof value === "string") return codeLabel(value);
  if (field.type === "bool") return value === true || value === "true" ? "Yes" : "No";
  if (field.type === "date" && typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDate(value, "en");
  if (field.type === "paise" && typeof value === "number") {
    const exact = `₹${(value / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
    return Math.abs(value) >= 1e7 ? `${exact} (${formatPaise(value, "en").slice(1)})` : exact;
  }
  return formText(value) || "—";
}
