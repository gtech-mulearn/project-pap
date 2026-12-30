type JsonLdProps = { type: "Person" | "Place" | "GovernmentOrganization"; name: string; url: string; image?: string; jobTitle?: string };

/** What the page is about, for search engines (schema.org). `<` is escaped, so a name cannot close the script. */
export function JsonLd({ type, ...facts }: JsonLdProps) {
  const data = JSON.stringify({ "@context": "https://schema.org", "@type": type, ...facts }).replaceAll("<", "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />;
}
