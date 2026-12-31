"use client";

import { useEffect, useRef } from "react";

/** How far the tip goes into the area, and the room between the button and the map or area, in px. */
const INSIDE = 12;
const GAP = 40;
const STEPS = 100;

/**
 * Moves the Explore button near the area marked on the map, both in this element's parent, and draws a dotted arrow from
 * one to the other. It is measured on every frame, as the area moves with a pinch or a glide, but drawn again only when
 * something has moved.
 */
export function AreaArrow() {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const [line, tip] = svg.current!.querySelectorAll("path");
    const parent = svg.current!.parentElement!;
    let link: HTMLElement | null = null;
    let moved = [0, 0];
    let drawn = "";
    let frame = 0;

    function draw() {
      frame = requestAnimationFrame(draw);
      const box = parent.getBoundingClientRect();
      const area = parent.querySelector<SVGPathElement>("path[data-selected]");
      const to = area?.getBoundingClientRect();
      const found = parent.querySelector<HTMLElement>("[data-explore]");
      if (found !== link) [link, moved] = [found, [0, 0]];
      const button = link?.getBoundingClientRect();
      const now = JSON.stringify([box, button, to]);
      if (now === drawn) return;
      svg.current!.style.visibility = area && button ? "" : "hidden"; // a place without a shape has no area
      if (!area || !to || !link || !button) return;

      // Its own place is beside the map, or under it on a phone.
      const [ownX, ownY, { width, height }] = [button.left - moved[0], button.top - moved[1], button];
      const beside = ownX > box.left + box.width / 2;
      let [left, top] = [ownX, ownY];
      if (beside) {
        // At the area's height, just off the map: it covers no other area.
        top = Math.min(Math.max(to.top + to.height / 2 - height / 2, box.top), box.bottom - height);
        const level = [...parent.querySelectorAll("path.leaflet-interactive")]
          .map((path) => path.getBoundingClientRect())
          .filter((other) => other.top < top + height && other.bottom > top);
        left = Math.min(Math.max(...level.map(({ right }) => right)) + GAP, ownX);
      } else {
        left = Math.min(Math.max(to.left + to.width / 2 - width / 2, box.left), box.right - width);
        top = Math.min(to.bottom + GAP, ownY);
      }
      moved = [left - ownX, top - ownY];
      link.style.translate = `${moved[0]}px ${moved[1]}px`;
      drawn = JSON.stringify([box, link.getBoundingClientRect(), to]);

      const [x, y] = beside ? [left - 6, top + height / 2] : [left + width / 2, top - 6];
      const [dx, dy] = [to.left + to.width / 2 - x, to.top + to.height / 2 - y];
      const length = Math.hypot(dx, dy);
      const toShape = area.getScreenCTM()!.inverse();
      const inArea = (part: number) => area.isPointInFill(new DOMPoint(x + dx * part, y + dy * part).matrixTransform(toShape));
      // To the area's near edge, so that its name stays free; to its middle, if the straight way misses a bent area.
      const edge = Array.from({ length: STEPS }, (_, i) => i / STEPS).find(inArea) ?? 1;
      const deeper = edge + INSIDE / length;
      const end = deeper < 1 && inArea(deeper) ? deeper : edge;

      const at = (px: number, py: number) => `${px - box.left} ${py - box.top}`;
      const [endX, endY] = [x + dx * end, y + dy * end];
      const bend = [x + (dx * end) / 2 + dy * end * 0.12, y + (dy * end) / 2 - dx * end * 0.12];
      line.setAttribute("d", `M${at(x, y)}Q${at(bend[0], bend[1])} ${at(endX, endY)}`);
      const angle = Math.atan2(endY - bend[1], endX - bend[0]);
      const wing = (turn: number) => at(endX - 12 * Math.cos(angle + turn), endY - 12 * Math.sin(angle + turn));
      tip.setAttribute("d", `M${wing(0.5)}L${at(endX, endY)}L${wing(-0.5)}`);
    }

    draw(); // before the button is seen in its own place
    return () => {
      cancelAnimationFrame(frame);
      if (link) link.style.translate = "";
    };
  }, []);

  return (
    <svg
      ref={svg}
      data-area-arrow
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full animate-in overflow-visible fill-none stroke-foreground stroke-4 fade-in motion-reduce:animate-none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path strokeDasharray="0 9" />
      <path />
    </svg>
  );
}
