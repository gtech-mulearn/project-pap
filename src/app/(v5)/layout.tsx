import type { Metadata } from "next";
import { Anek_Latin, Anek_Malayalam, IBM_Plex_Mono } from "next/font/google";
import { getLang } from "@/lib/get-lang";
import { site } from "@/data/site";
import "./globals.css";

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

/** Figma "Mono/ID" (IBM Plex Mono 400, 12/16): official record IDs. */
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: site.name[lang],
    description:
      lang === "ml"
        ? "നിങ്ങളെ ആര് പ്രതിനിധീകരിക്കുന്നു, അവർ എന്ത് വാഗ്ദാനം ചെയ്തു, എന്ത് നിർമ്മിച്ചു."
        : "Who represents you, what they promised, what was built and the money set aside for it.",
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await getLang();

  return (
    <html lang={lang} className={`${anekLatin.variable} ${anekMalayalam.variable} ${plexMono.variable}`}>
      <body className="flex min-h-screen flex-col">
        {/* Each page renders its own header (Home: v3 language bar; inner screens: SiteHeader). No page shows a footer;
            SiteFooter is kept in components/layout but not rendered. */}
        {children}
      </body>
    </html>
  );
}
