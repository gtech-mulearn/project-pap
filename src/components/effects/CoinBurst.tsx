"use client";

import { useEffect, useRef } from "react";
import { COIN_SPRITE } from "@/components/art";
import { useReducedMotion } from "@/hooks";
import { cn } from "@/lib/utils";
import { startCoinBurst } from "./coin-burst.logic";
import type { CoinBurstProps } from "./effects.types";

/**
 * Figma's gold coin (595:44368) spilling out of a glance card, under gravity, fading out.
 * Custom: a particle effect, which shadcn does not cover. Never takes clicks; off with reduced motion.
 */
export function CoinBurst({ burst, className }: CoinBurstProps) {
  const layer = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = layer.current;
    if (!burst || reduced || !el) return;
    return startCoinBurst({
      addCoin: () => {
        const coin = document.createElement("img");
        coin.src = COIN_SPRITE.src;
        coin.alt = "";
        coin.className = "absolute -top-2 -left-2 size-4 max-w-none";
        el.append(coin);
        return {
          place: (c, opacity) => {
            coin.style.transform = `translate(${c.x}px, ${c.y}px) rotate(${c.rotation}deg)`;
            coin.style.opacity = String(opacity);
          },
          remove: () => coin.remove(),
        };
      },
      requestFrame: (step) => requestAnimationFrame(step),
      cancelFrame: (id) => cancelAnimationFrame(id),
    });
  }, [burst, reduced]);

  return (
    <span
      ref={layer}
      aria-hidden="true"
      data-slot="coin-burst"
      className={cn("pointer-events-none absolute top-2/5 left-1/2 z-10 size-0", className)}
    />
  );
}
