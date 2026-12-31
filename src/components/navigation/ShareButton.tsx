"use client";

import { ShareIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import { t } from "@/lib/i18n";
import { toast } from "@/lib/toast";
import type { ShareButtonProps } from "./navigation.types";

/** Figma V6/Share button (564:8323): the phone's share sheet, or copy the link and say so (Figma V6/Toast). */
export function ShareButton({ lang, title, className }: ShareButtonProps) {
  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // The reader closed the share sheet: nothing to do.
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    toast(t(lang, "common.link_copied"));
  }

  return (
    <Button variant="outline" className={className} onClick={share}>
      <ShareIcon className="size-5" />
      {t(lang, "mla.share")}
    </Button>
  );
}
