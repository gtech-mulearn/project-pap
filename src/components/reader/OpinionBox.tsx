"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { PlaceSection } from "@/components/sections/places/PlaceSection";
import { t, type Lang } from "@/lib/i18n";
import { ReaderError, errorText, reader, ratingPath, type WorkRating } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { FeedbackLink } from "./FeedbackLink";
import { SETTINGS_KEY, useFeature, useReaderMe } from "./hooks";
import { VerifyStep } from "./VerifyStep";

type OpinionBoxProps = {
  lang: Lang;
  workId: string;
  initial: WorkRating | null;
};

const SCORES = Array.from({ length: 10 }, (_, i) => i + 1);

/**
 * "Public opinion" on a work (§18 rating, §25): the residents' average out of 10, the reader's own score and a private
 * comment. Kept in its own box, labelled as opinion, away from the status and the money. `initial` is the public
 * summary read with the page (null when off or unreadable: only the comment link may show).
 */
export function OpinionBox({ lang, workId, initial }: OpinionBoxProps) {
  const qc = useQueryClient();
  const canRate = useFeature("ratings") && initial !== null;
  const canComment = useFeature("comments");
  const { data: me } = useReaderMe();
  const key = ["reader", "rating", workId];
  const own = useQuery({
    queryKey: key,
    queryFn: () => reader<WorkRating>(ratingPath(workId)),
    enabled: !!me?.signed_in,
    retry: false,
  });
  // undefined: no score waits; null: a take-back waits for verification.
  const [waiting, setWaiting] = useState<number | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!initial && !canComment) return null;
  const rating = own.data ?? initial;
  const mine = own.data?.mine ?? null;

  async function rate(score: number | null) {
    setBusy(true);
    setError(null);
    try {
      const next = await reader<WorkRating>(
        ratingPath(workId),
        score === null ? { method: "DELETE" } : { method: "PUT", body: { score } },
      );
      qc.setQueryData(key, next);
      setWaiting(undefined);
      toast.success(t(lang, score === null ? "reader.rate.removed" : "reader.rate.saved"));
    } catch (err) {
      if (err instanceof ReaderError && err.needsVerify) {
        setWaiting(score);
      } else {
        if (err instanceof ReaderError && err.status === 409) void qc.invalidateQueries({ queryKey: SETTINGS_KEY });
        setError(errorText(err));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <PlaceSection title={t(lang, "reader.opinion.title")}>
      <p className="text-row-meta text-muted-foreground">{t(lang, "reader.opinion.note")}</p>
      {rating && (
        <div className="flex flex-col gap-3 rounded-md border-2 border-border bg-card px-4 py-3.5">
          <p aria-live="polite">
            {rating.average === null ? (
              <span className="text-row-title">{t(lang, "reader.opinion.none")}</span>
            ) : (
              <>
                <span className="text-section-title">
                  {t(lang, "reader.opinion.average", {
                    avg: rating.average.toFixed(1),
                  })}
                </span>{" "}
                <span className="text-note text-muted-foreground">
                  {rating.count === 1
                    ? t(lang, "reader.opinion.fromOne")
                    : t(lang, "reader.opinion.fromMany", {
                        n: rating.count ?? 0,
                      })}
                </span>
              </>
            )}
          </p>
          {canRate && (
            <fieldset disabled={busy || own.isFetching} className="flex flex-col gap-2">
              <legend className="mb-2 text-row-meta font-bold">{t(lang, "reader.rate.label")}</legend>
              <div className="grid grid-cols-5 gap-2">
                {SCORES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={mine === n}
                    onClick={() => rate(n)}
                    className={cn(
                      "h-11 cursor-pointer rounded-full border-2 border-border text-button transition-colors disabled:cursor-default disabled:opacity-60",
                      mine === n ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
              {mine !== null && (
                <p className="text-row-meta">
                  {t(lang, "reader.rate.mine", { n: mine })}{" "}
                  <button type="button" onClick={() => rate(null)} className="cursor-pointer font-bold underline">
                    {t(lang, "reader.rate.remove")}
                  </button>
                </p>
              )}
            </fieldset>
          )}
          {error && (
            <p role="alert" className="text-note font-bold text-destructive">
              {error}
            </p>
          )}
          {waiting !== undefined && (
            <VerifyStep lang={lang} onVerified={() => rate(waiting)} onCancel={() => setWaiting(undefined)} />
          )}
        </div>
      )}
      <FeedbackLink lang={lang} type="comment" targetId={workId} />
    </PlaceSection>
  );
}
