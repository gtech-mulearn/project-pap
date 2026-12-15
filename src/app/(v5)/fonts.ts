import { Anek_Latin, Anek_Malayalam, IBM_Plex_Mono } from "next/font/google";

// The old layout's fonts, for global-not-found.tsx (same settings as (v5)/layout.tsx).
const anekLatin = Anek_Latin({
  variable: "--font-anek-latin",
  subsets: ["latin"],
  weight: ["400", "700", "800"],
  display: "swap",
});

const anekMalayalam = Anek_Malayalam({
  variable: "--font-anek-malayalam",
  subsets: ["malayalam", "latin"],
  weight: ["400", "700", "800"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

export const v5FontClasses = `${anekLatin.variable} ${anekMalayalam.variable} ${plexMono.variable}`;
