import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { JsonLd } from "./JsonLd";

it("escapes a name that would close the script (#121)", () => {
  const html = renderToStaticMarkup(<JsonLd type="Person" name="</script><b>" url="https://pap.example/mp/x" />);
  expect(html.match(/<\/script>/g)).toHaveLength(1);
  expect(JSON.parse(html.replace(/<\/?script[^>]*>/g, ""))).toMatchObject({ "@type": "Person", name: "</script><b>" });
});
