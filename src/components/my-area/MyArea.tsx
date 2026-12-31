"use client";

import Link from "next/link";
import { Button } from "@/components/ui";
import { localePath, t, type Lang } from "@/lib/i18n";
import { toast } from "@/lib/toast";
import { storeArea, useSavedArea } from "./saved-area";

/** On Home: the saved area's link and a way to remove it. Nothing is drawn while no area is saved. */
export function MyArea({ lang }: { lang: Lang }) {
  const area = useSavedArea();
  if (!area) return null;

  return (
    <div className="mt-5 flex max-w-135 items-center gap-3 rounded-tile border-2 border-border bg-card px-4 py-2">
      {/* No prefetch: opening Home must not tell the server which area is saved. */}
      <Link href={localePath(lang, area.path)} prefetch={false} className="min-w-0 flex-1 py-1 wrap-anywhere hover:underline">
        <span className="block text-chip text-emphasis">{t(lang, "myArea.title")}</span>
        <span className="block text-row-title">{area.name[lang]} ›</span>
      </Link>
      <Button
        variant="ghost"
        size="pill"
        className="px-3 shadow-none"
        aria-label={t(lang, "myArea.removeThis")}
        onClick={() => toast(t(lang, storeArea(null) ? "myArea.removed" : "myArea.failed"))}
      >
        {t(lang, "myArea.remove")}
      </Button>
    </div>
  );
}
