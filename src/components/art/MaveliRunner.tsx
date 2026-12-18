import Image from "next/image";
import { cn } from "@/lib/utils";
import type { MaveliRunnerProps } from "./art.types";

const SRC = "/art/maveli/maveli-run.webp";
// v6 prototype run cycle: one picture three times. Each leg layer shows only its own leg (left or right half below
// the waist), so two legs swing; the top reaches down to 80% and covers the leg cuts, so the hips never show a gap.
const FRONT_LEG = "[clip-path:inset(62%_47%_0_0)] origin-[36%_73%] motion-safe:animate-maveli-leg";
const BACK_LEG = "[clip-path:inset(62%_0_0_50%)] origin-[60%_73%] motion-safe:animate-maveli-leg-back";
const TOP = "z-2 [clip-path:inset(0_0_20%_0)]";
// Three cream puffs kicked up behind the heels, one every 220 ms.
const PUFFS = ["w-[26%]", "w-[20%] [animation-delay:220ms]", "w-[30%] [animation-delay:440ms]"];

/** The running Maveli (Figma span.mvr): decorative, its box sets the size (the picture is 440 × 387, facing left). */
export function MaveliRunner({ dust = false, className }: MaveliRunnerProps) {
  const layer = (extra: string) => (
    <Image src={SRC} alt="" width={440} height={387} unoptimized className={cn("absolute inset-0 size-full", extra)} />
  );
  return (
    <span aria-hidden="true" className={cn("relative block aspect-[440/387]", className)}>
      {/* The whole body rocks on its feet and bobs; only the legs move on their own. */}
      <span className="absolute inset-0 origin-bottom motion-safe:animate-maveli-rock">
        <span className="absolute inset-0 motion-safe:animate-maveli-bob">
          {layer(FRONT_LEG)}
          {layer(BACK_LEG)}
          {layer(TOP)}
        </span>
      </span>
      {dust && (
        <span className="absolute -right-[6%] bottom-0 h-[24%] w-[34%]">
          {PUFFS.map((puff) => (
            <span
              key={puff}
              className={cn(
                "absolute right-[10%] bottom-0 aspect-square rounded-full border-[1.5px] border-foreground/35 bg-maveli-dust opacity-0 motion-safe:animate-maveli-dust",
                puff,
              )}
            />
          ))}
        </span>
      )}
    </span>
  );
}
