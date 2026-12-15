import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils.v5";
import { Button } from "@/components/ui/button.v5";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { ElectionFilterProps } from "../types";

/**
 * 03 election filter (not in Figma; awaiting owner approval): a shadcn DropdownMenu. The trigger is the white pill
 * (Button variant "pill", shared with LocationPill). Each option is a real link (`?election=…`), so the choice survives
 * refresh and can be shared; the current one is marked (aria-current, check). Radix handles open/close, focus,
 * Escape, outside clicks and staying inside the viewport (collisionPadding).
 */
export function ElectionFilter({ label, options, current }: ElectionFilterProps) {
  const selected = options.find((o) => o.key === current) ?? options[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="pill" size="pill" aria-label={`${label}: ${selected.label}`}>
          {selected.label}
          <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={16} aria-label={label}>
        {options.map((o) => {
          const isCurrent = o.key === selected.key;
          return (
            <DropdownMenuItem key={o.key} asChild>
              <Link
                href={o.href}
                scroll={false}
                aria-current={isCurrent ? "true" : undefined}
                className={cn("cursor-pointer text-base", isCurrent && "bg-accent font-bold text-accent-foreground")}
              >
                {o.label}
                {isCurrent && <Check aria-hidden className="ml-auto size-4 text-foreground" />}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
