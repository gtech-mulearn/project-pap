import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

/** Layers (docs/architecture.md): a folder never imports the ones above it. Tests may reach further. */
const layer = (files, group, message, allowTypeImports = false) => ({
  files,
  ignores: ["**/*.test.{ts,tsx}"],
  rules: { "@typescript-eslint/no-restricted-imports": ["error", { patterns: [{ group, message, allowTypeImports }] }] },
});

/** Class names the design system replaces, wherever they are written. */
const CLASS_RULES = [
  ["-\\[#[0-9a-fA-F]{3,8}\\]", "No hex colours in class names: use a colour token of globals.css."],
  [
    "(^|[\\s:])(text|bg|border(-[trblxyse])?|ring|fill|stroke|outline|from|via|to)-((white|black)(?!\\x2F)|(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|cream|zari)-[0-9]+)(?![\\w-])",
    "No palette colours in class names: use a semantic token of globals.css (a see-through white or black, as in black/15, is fine).",
  ],
  [
    "(^|[\\s:])-?((min-|max-)?[wh]|size|[mp][xytrbl]?|gap(-[xy])?|top|right|bottom|left|inset|rounded|leading|text)-\\[-?[0-9.]+px\\]",
    "No pixel values in class names: use the spacing scale (1 = 4px) or a token of globals.css.",
  ],
].flatMap(([regex, message]) => [
  { selector: `Literal[value=/${regex}/]`, message },
  { selector: `TemplateElement[value.raw=/${regex}/]`, message },
]);

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      // `typeof import("…")` stays allowed: the tests type vi.importActual with it.
      "@typescript-eslint/consistent-type-imports": ["error", { disallowTypeAnnotations: false }],
      "no-restricted-syntax": [
        "error",
        ...CLASS_RULES,
        { selector: "JSXAttribute[name.name='className'] > JSXExpressionContainer TemplateLiteral[expressions.length>0]", message: "Join class names with cn()." },
      ],
    },
  },
  layer(["src/lib/**", "src/data/**"], ["@/components", "@/components/**", "@/hooks", "@/hooks/**", "@/app/**", "**/../components/**", "**/../app/**"], "lib and data are below components, hooks and app."),
  layer(["src/hooks/**", "src/stores/**"], ["@/components", "@/components/**", "@/app/**", "**/../components/**", "**/../app/**"], "Hooks and stores are below components and app."),
  layer(["src/components/{sections,admin}/**"], ["@/app/**", "**/../app/**"], "components are below app."),
  layer(
    ["src/components/!(sections|admin|ui)/**"],
    ["@/app/**", "@/components/sections/**", "@/components/admin/**", "**/../app/**", "**/../sections/**", "**/../admin/**"],
    "Shared components are below sections and admin.",
  ),
  layer(
    ["src/components/ui/**"],
    ["@/app/**", "@/components/**", "!@/components/ui", "!@/components/ui/**", "@/data", "@/data/**", "@/lib/api", "@/lib/api/**"],
    "UI primitives take their data through props.",
    true,
  ),
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      ".open-next/**",
      ".wrangler/**",
      "cloudflare-env.d.ts",
    ],
  },
];

export default eslintConfig;
