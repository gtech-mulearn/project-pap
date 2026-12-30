"use client";

import { useEffect, useRef, type RefObject } from "react";

type Pinch = {
  /** How far the fingers have spread since the pinch began: over 1 is zooming in. */
  total: number;
  /** The point between the fingers, or the pointer, on the page's screen. */
  x: number;
  y: number;
  /** How far that point moved since the last call (two fingers dragging). */
  dx: number;
  dy: number;
};

type PinchHandlers = {
  /** Return true when the pinch has done its work: the rest of it is ignored. */
  onPinch: (pinch: Pinch) => boolean;
  onEnd?: () => void;
};

/** Safari on a Mac tells a trackpad pinch with its own events. */
type GestureEvent = MouseEvent & { scale: number };

/** A trackpad pinch comes as wheel events with no last one: this long without any ends it. */
const WHEEL_END_MS = 200;
/** One notch of a mouse wheel (with Ctrl) is 100 or more; a trackpad sends a few at a time. */
const MAX_DELTA = 50;
/** When the last pinching wheel event came, for the whole page: what one map opened must not take the rest of the pinch. */
let lastWheel = -Infinity;

/**
 * Pinches over an element: two fingers on a touch screen, a trackpad, or the mouse wheel with Ctrl. Only pinches are
 * taken: one finger, and a wheel or two-finger scroll, still scroll the page. The element also needs the classes
 * `touch-pan-x touch-pan-y`, or a touch browser zooms the page itself.
 */
export function usePinch(target: RefObject<Element | null>, enabled: boolean, handlers: PinchHandlers) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    const element = target.current;
    if (!element || !enabled) return;
    const listeners = new AbortController();
    const options = { passive: false, signal: listeners.signal };
    let now: { x: number; y: number; spent: boolean } | null = null;

    const begin = (x: number, y: number, spent = false) => (now = { x, y, spent });
    const move = (total: number, x: number, y: number) => {
      if (!now || now.spent) return;
      const [dx, dy] = [x - now.x, y - now.y];
      Object.assign(now, { x, y });
      now.spent = latest.current.onPinch({ total, x, y, dx, dy });
    };
    const end = () => {
      if (now && !now.spent) latest.current.onEnd?.();
      now = null;
    };

    let [wheelTotal, timer] = [1, 0];
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault(); // or the browser zooms the page
      const since = event.timeStamp - lastWheel;
      lastWheel = event.timeStamp;
      if (!now) {
        wheelTotal = 1;
        begin(event.clientX, event.clientY, since < WHEEL_END_MS);
      }
      const pixels = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : event.deltaY * 16;
      wheelTotal *= Math.exp(-Math.max(-MAX_DELTA, Math.min(MAX_DELTA, pixels)) / 100);
      move(wheelTotal, event.clientX, event.clientY);
      clearTimeout(timer);
      timer = window.setTimeout(end, WHEEL_END_MS);
    };

    let apart = 1;
    const between = ({ touches: [a, b] }: TouchEvent) => ({
      distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
    });
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      const { distance, x, y } = between(event);
      apart = distance;
      begin(x, y);
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 2 || !now) return;
      if (event.cancelable) event.preventDefault();
      const { distance, x, y } = between(event);
      move(distance / apart, x, y);
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) end();
    };

    const onGesture = (event: Event) => {
      event.preventDefault();
      const { type, scale, clientX, clientY } = event as GestureEvent;
      if (type === "gesturestart") begin(clientX, clientY);
      else if (type === "gesturechange") move(scale, clientX, clientY);
      else end();
    };

    element.addEventListener("wheel", onWheel as EventListener, options);
    element.addEventListener("touchstart", onTouchStart as EventListener, options);
    element.addEventListener("touchmove", onTouchMove as EventListener, options);
    for (const type of ["touchend", "touchcancel"]) element.addEventListener(type, onTouchEnd as EventListener, options);
    // An iPhone or iPad sends these beside its touches, which are already read.
    if (navigator.maxTouchPoints === 0) {
      for (const type of ["gesturestart", "gesturechange", "gestureend"]) element.addEventListener(type, onGesture, options);
    }
    return () => {
      clearTimeout(timer);
      listeners.abort();
    };
  }, [target, enabled]);
}
