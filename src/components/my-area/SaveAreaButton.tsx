"use client";

import { PinIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import { t, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { storeArea, useSavedArea, type SavedArea } from "./saved-area";

/** On a ward or place page: saves it as "My area" in this browser, or removes it when it is the saved one. */
export function SaveAreaButton({ lang, area, className }: { lang: Lang; area: SavedArea; className?: string }) {
  const saved = useSavedArea()?.path === area.path;

  function toggle() {
    const done = storeArea(saved ? null : area);
    toast(t(lang, !done ? "myArea.failed" : saved ? "myArea.removed" : "myArea.saved"));
  }

  return (
    <Button variant="outline" size="pill" className={cn("w-fit", className)} onClick={toggle}>
      <PinIcon className="size-5" />
      {t(lang, saved ? "myArea.removeThis" : "myArea.save")}
    </Button>
  );
}
