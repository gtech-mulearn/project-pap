import { Card, CardDescription, CardTitle } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { PromptCardProps } from "./home.types";

/** Figma V6/Prompt card (583:228): the dashed hint card. */
export function PromptCard({ title, body, className }: PromptCardProps) {
  return (
    <Card tone="dashed" className={cn("w-75.5 gap-1.5 p-5", className)}>
      <CardTitle>{title}</CardTitle>
      <CardDescription>{body}</CardDescription>
    </Card>
  );
}
