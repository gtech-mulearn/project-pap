# project-pap
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Two apps: the public site and the staff console

The staff console (`/admin`) and its proxy to the staff API (`/api/staff`) are a separate app with its own hostname, never part of the public site (trust zones, rule 10). Their route files are named `*.console.tsx` / `*.console.ts`, and `PAP_APP=console` selects them (see `next.config.ts`).

| | Public site | Staff console |
|---|---|---|
| Develop | `npm run dev` (port 3000) | `npm run dev:console` (port 3001) |
| Build | `npm run build` | `npm run build:console` |
| Cloudflare | `npm run cf:deploy` (Worker `political-accountability`) | `npm run cf:deploy:console` (Worker `political-accountability-console`) |
| Docker | `docker build .` | `docker build --build-arg PAP_APP=console .` |

**Go-live check:** the public hostname answers 404 for `/admin` and `/api/staff/auth/me`; the console's hostname serves `/admin`.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
