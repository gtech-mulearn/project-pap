import { cache } from "react";
import type { Localized } from "@/lib/i18n";
import type { SourceRecord } from "@/data/records";
import { liveCopy } from "@/data/live-copy";
import { localize } from "../format";
import { getSourceRecord } from "../services";
import type { SourceCard } from "../types";

/**
 * 20 Source record from GET /records/{hash12}, as the SourceRecord the page already renders.
 * "Added here" is the date it was collected; "Issued" only when the document's own date is known.
 * The record ID shown is the official reference; without one the card shows no ID (the short ID stays in the URL).
 */
export type LiveSourceRecord = SourceRecord & { citedBy: number };

const dateOnly = (ts: string | null) => (ts ? ts.slice(0, 10) : undefined);

function typeLabel(type: string): Localized {
  const known = liveCopy.source.types[type];
  if (known) return known;
  const text = type.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  return { en: text, ml: text };
}

export const loadSourceRecord = cache(async (hash12: string): Promise<LiveSourceRecord | null> => {
  const found = await getSourceRecord(hash12);
  if (!found) return null;
  const r = found.record;
  return {
    id: r.hash12,
    kind: typeLabel(r.type),
    title: localize(r.title, liveCopy.notAddedYet),
    issuer: localize(r.issued_by, liveCopy.notAddedYet),
    recordId: r.official_reference ?? undefined,
    issued: dateOnly(r.document_on),
    added: dateOnly(r.collected_at),
    url: r.source_url ?? r.original_url ?? undefined,
    citedBy: found.citedBy,
  };
});

/** A v1.2 source card (§2.2) as the record a card draws, with no extra request. Cards for restricted sources never come. */
function sourceFromCard(card: SourceCard): SourceRecord {
  return {
    id: card.id,
    kind: typeLabel(card.type),
    title: localize(card.title, liveCopy.notAddedYet),
    issuer: localize(card.issued_by, liveCopy.notAddedYet),
    recordId: card.official_reference ?? undefined,
    issued: card.document_on ?? undefined,
    url: card.source_url ?? undefined,
  };
}

/** Cards in order, each document once. */
export function sourcesFromCards(cards: (SourceCard | null | undefined)[]): SourceRecord[] {
  const seen = new Set<string>();
  return cards.filter((c): c is SourceCard => !!c && !seen.has(c.id) && !!seen.add(c.id)).map(sourceFromCard);
}
