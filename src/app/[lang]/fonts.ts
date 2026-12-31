import { Anek_Latin, Anek_Malayalam, Roboto_Mono } from "next/font/google";
import { cn } from "@/lib/utils";

// "optional": a font that arrives late waits for the next page, as changing it on screen moved the text (#239).
const anekLatin = Anek_Latin({
  subsets: ["latin"],
  weight: ["400", "700", "800"],
  variable: "--font-anek-latin",
  display: "optional",
});

const anekMalayalam = Anek_Malayalam({
  subsets: ["malayalam"],
  weight: ["400", "700", "800"],
  variable: "--font-anek-malayalam",
  display: "optional",
});

// Only the source reference codes use it, so it is not preloaded on every page.
const robotoMono = Roboto_Mono({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-roboto-mono",
  display: "swap",
  preload: false,
});

/** The v6 font variables for <html>: [lang]/layout and the site-wide 404 (global-not-found). */
export const v6FontClasses = cn(anekLatin.variable, anekMalayalam.variable, robotoMono.variable);
