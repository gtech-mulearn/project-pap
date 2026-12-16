import Image from "next/image";
import { cn } from "@/lib/utils";
import type { MaveliRunnerProps } from "./art.types";

const SRC = "/art/maveli/maveli-run.webp";
// Figma img.mvr-leg / img.mvr-top: one picture three times, cut at the waist; the legs swing under the bobbing body.
const LEGS = "[clip-path:inset(60%_0_0_0)] origin-[50%_62%]";
const TOP = "[clip-path:inset(0_0_38%_0)] origin-[50%_62%]";

/** The running Maveli (Figma span.mvr): decorative, its box sets the size (the picture is 440 × 387). */
export function MaveliRunner({ dust = false, className }: MaveliRunnerProps) {
  const layer = (extra: string) => (
    <Image src={SRC} alt="" width={440} height={387} unoptimized className={cn("absolute inset-0 size-full", extra)} />
  );
  return (
    <span aria-hidden="true" className={cn("relative block aspect-[440/387]", className)}>
      {layer(`${LEGS} motion-safe:animate-maveli-leg-back`)}
      {layer(`${LEGS} motion-safe:animate-maveli-leg`)}
      {layer(`${TOP} motion-safe:animate-maveli-bob`)}
      {dust && (
        // Figma i.mvr-dust: three cream puffs kicked up behind the heels.
        <span className="absolute bottom-[10%] left-[7%] flex items-end gap-0.5 motion-safe:animate-maveli-dust">
          <span className="size-2 rounded-full border border-foreground/35 bg-maveli-dust" />
          <span className="size-1.75 rounded-full border border-foreground/35 bg-maveli-dust" />
          <span className="size-1 rounded-full border border-foreground/35 bg-maveli-dust" />
        </span>
      )}
    </span>
  );
}
