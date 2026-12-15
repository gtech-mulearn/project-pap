"use client";

import { useRouter } from "next/navigation";
import { useId } from "react";
import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import { DISTRICTS } from "@/data";
import { localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { DistrictSectionProps } from "./district.types";

/** Figma div.term with select#dsel: jump to another district's page. */
export function DistrictPicker({ lang, slug, className }: DistrictSectionProps) {
  const router = useRouter();
  const id = useId();

  return (
    <div className={cn("flex flex-col gap-1.5 desk:flex-row desk:items-center desk:gap-2", className)}>
      <Label htmlFor={id} className="text-chip font-bold text-muted-foreground">
        {t(lang, "district.picker")}
      </Label>
      <Select value={slug} onValueChange={(next) => router.push(localePath(lang, `/district/${next}`))}>
        <SelectTrigger id={id} className="w-full desk:w-51.5">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {DISTRICTS.map((district) => (
            <SelectItem key={district.slug} value={district.slug}>
              {t(lang, `district.${district.slug}.name`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
