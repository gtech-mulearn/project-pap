"use client";

import { useEffect, useRef } from "react";
import { useMediaQuery, useReducedMotion } from "@/hooks";
import { TRAIL_COLOUR_VARS } from "./cursor-trail.config";
import { addStar, liveStars, makeStar, shouldSpawn, starLook } from "./cursor-trail.logic";
import type { Star } from "./effects.types";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rotation: number) {
  const outer = size / 2;
  const inner = outer * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation - Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * A trail of small stars behind the mouse. One full-screen canvas that never takes clicks.
 * Off on touch screens and when the system asks for reduced motion.
 */
export function CursorTrail() {
  const reduced = useReducedMotion();
  const finePointer = useMediaQuery(FINE_POINTER, false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enabled = finePointer && !reduced;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!enabled || !canvas || !ctx) return;

    // A canvas can't use classes, so read the theme colours once.
    const style = getComputedStyle(document.documentElement);
    const colours = TRAIL_COLOUR_VARS.map((v) => style.getPropertyValue(v).trim());

    let stars: Star[] = [];
    let count = 0;
    let last: { x: number; y: number } | null = null;
    let frame = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      const now = performance.now();
      stars = liveStars(stars, now);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const star of stars) {
        const { size, alpha } = starLook(star, now);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colours[star.colour] ?? "";
        drawStar(ctx, star.x, star.y, size, star.rotation);
      }
      ctx.globalAlpha = 1;
      // Stop the loop when nothing is left to draw; the next move restarts it.
      frame = stars.length > 0 ? requestAnimationFrame(draw) : 0;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !shouldSpawn(last, e.clientX, e.clientY)) return;
      last = { x: e.clientX, y: e.clientY };
      stars = addStar(stars, makeStar(count++, e.clientX, e.clientY, performance.now()));
      if (!frame) frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;
  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-trail size-full" />;
}
