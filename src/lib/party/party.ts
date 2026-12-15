import config from "@/data/party-colours.json";
import type { Alliance, PartyColour } from "./party.types";

const PARTIES: Record<string, { alliance: string | null }> = config.parties;
const ALLIANCE_HUES = Object.values(config.alliances)
  .map(({ colour }) => hexToHue(colour))
  .filter((hue): hue is number => hue !== null);

function isAlliance(value: string | null | undefined): value is Alliance {
  return value === "LDF" || value === "UDF" || value === "NDA" || value === "NONE";
}

/** FNV-1a, 32 bit (party-colours.json "auto.rule"). */
function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (const char of text) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

function hexToHue(hex: string): number | null {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return null; // grey: no hue to keep away from
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round(h * 60 + 360) % 360;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)) as [number, number, number];
}

function luminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const INK_LUMINANCE = luminance([0x1b, 0x1a, 0x14]);

/**
 * The colour of a party chip. A party in the config takes its alliance colour; any other party gets a stable
 * automatic colour from its short name, kept 20° away from the alliance hues, with white or ink text by contrast.
 */
export function partyColour(shortName: string): PartyColour {
  const name = shortName.trim().toUpperCase();
  const alliance = PARTIES[name]?.alliance;
  if (isAlliance(alliance)) return { kind: "alliance", alliance };

  const hash = fnv1a(name);
  let hue = hash % 360;
  for (let tries = 0; tries < 24 && ALLIANCE_HUES.some((a) => Math.min(Math.abs(hue - a), 360 - Math.abs(hue - a)) < 20); tries++) {
    hue = (hue + 15) % 360;
  }
  const lightness = [36, 44, 52][(hash >>> 9) % 3];
  const saturation = [52, 62, 72][(hash >>> 13) % 3];
  const rgb = hslToRgb(hue, saturation / 100, lightness / 100);
  const fill = `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  const bg = luminance(rgb);
  const onWhite = 1.05 / (bg + 0.05);
  const onInk = (bg + 0.05) / (INK_LUMINANCE + 0.05);
  return { kind: "auto", fill, text: onWhite >= onInk ? "white" : "ink" };
}
