"use client";

import { PinIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import { useMapConfig } from "@/hooks";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { LocationMarkProps } from "./search.types";

const DISC = "size-11 shrink-0 rounded-full border-2 border-border bg-secondary";

/**
 * Figma V6/Location button (583:188): "use my location". Only a picture while the map, whose shapes it needs, or its
 * use of the location is switched off in the backend.
 */
export function LocationMark({ lang, busy, onLocate }: LocationMarkProps) {
  const { config } = useMapConfig(false);
  if (!config?.enabled || !config.use_location) {
    return (
      <span aria-hidden="true" className={cn("flex items-center justify-center", DISC)}>
        <PinIcon className="size-5.5" />
      </span>
    );
  }
  return (
    // aria-disabled, not disabled: the focus stays on it while it looks.
    <Button variant="outline" size="icon" aria-label={t(lang, "locate.button")} aria-disabled={busy} type="button" className={DISC} onClick={() => !busy && onLocate(config.map_version)}>
      <PinIcon className={cn("size-5.5", busy && "motion-safe:animate-pulse")} />
    </Button>
  );
}
