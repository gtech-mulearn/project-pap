import type { ReactNode } from "react";
import type { GlyphName } from "@/components/art";
import type { ChainRung, Crumb } from "@/components/sections/places/places.types";
import type {
  FundBar,
  LiveDeclaration,
  LiveFunds,
  LiveManifesto,
  LiveProject,
  LivePromise,
  LiveSourceRecord,
  ManifestoRow,
  RecordStatus,
} from "@/lib/api";
import type { SourceRecord } from "@/data/records";
import type { LivePerson } from "@/lib/api/adapters/person";
import type { Lang } from "@/lib/i18n";

export type RecordShellProps = {
  lang: Lang;
  trail: Crumb[];
  chain?: ChainRung[];
  eyebrow: string;
  title: string;
  /** The title's language, when it is not the page's. */
  titleLang?: Lang;
  /** The title awaits a check: the "?" mark follows it. */
  titleAwaiting?: boolean;
  /** Perched on the title (16: the kathakali, 150 px). */
  glyph?: GlyphName;
  /** The line under the title: text, a status badge, a glyph. */
  summary?: ReactNode;
  /** The record the footnote's "Report an error" is about (an API ID). */
  recordId?: string;
  /** The record behind the footnote's "What changed" (an API ID). */
  changesId?: string;
  children: ReactNode;
};

export type RecordBadgeProps = { status: RecordStatus; label: string; className?: string };

export type SourceCardProps = { lang: Lang; record: SourceRecord; className?: string };

export type OlaBoardProps = { children: ReactNode; className?: string };

/** `source`: a link to the figure's own document; `label` names it for screen readers (the link reads "Source"). */
type StatCard = { id: string; label: string; value: string; awaitingVerification?: boolean; source?: { href: string; label: string } };

export type StatCardsProps = { lang: Lang; cards: StatCard[]; className?: string };

export type ManifestoPromisesProps = {
  lang: Lang;
  title: string;
  total: number;
  counts: LiveManifesto["counts"];
  rows: ManifestoRow[];
  /** Promise URL by promise ID. */
  hrefs: Record<string, string>;
};

export type PromiseRowProps = { lang: Lang; row: ManifestoRow; href: string };

export type RecordTimelineProps = { lang: Lang; records: SourceRecord[] };

export type ChainStepsProps = { steps: { label: string; value: string }[] };

export type FundBarsProps = { lang: Lang; bars: FundBar[] };

export type WhatMarkProps = { lang: Lang; className?: string };

export type DeclarationDetailsProps = { lang: Lang; declaration: LiveDeclaration; className?: string };
export type DeclarationViewProps = { lang: Lang; person: LivePerson; declaration: LiveDeclaration | null };
export type ManifestoViewProps = { lang: Lang; manifesto: LiveManifesto };
export type PromiseViewProps = { lang: Lang; entry: LivePromise };
export type ProjectViewProps = { lang: Lang; project: LiveProject };
export type FundsViewProps = { lang: Lang; funds: LiveFunds; year: string | undefined; scheme: string | undefined };
export type SourceViewProps = { lang: Lang; record: LiveSourceRecord; usedOn: string | null };
