import { useId } from "react";
import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { PlacePanelProps } from "./district.types";

/** Figma div.panel: a white panel with a heading and its rows. */
export function PlacePanel({ title, children, className }: PlacePanelProps) {
  const id = useId();

  return (
    <Card tone="line" role="region" aria-labelledby={id} className={cn("min-w-0 gap-4.25 p-4.75 pt-5", className)}>
      <h2 id={id} className="text-panel-title">
        {title}
      </h2>
      {children}
    </Card>
  );
}
