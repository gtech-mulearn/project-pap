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

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy and roll back

The live site is the Cloudflare Worker `project-pap`: https://project-pap.pap-demo.workers.dev. The `name` in `wrangler.jsonc` must stay the same as the Worker's name in the Cloudflare dashboard. With another name, a command-line deploy creates a second site and leaves the live one unchanged.

### Deploy

**Normal way:** merge a pull request into `dev`. Cloudflare then builds and deploys the live site. The result is the `Workers Builds: project-pap` check on the merge commit.

The build reads `PAP_MEDIA_URL`, the server people's photos come from. When it changes, set it in the Cloudflare dashboard as a **build** variable (the Worker's Settings → Build) and deploy again. Photos from any other server are blocked and people's initials show instead.

**From the command line** (needs access to the Cloudflare account):

1. Use Node 22 (`nvm use`), switch to an up-to-date `dev` with no local changes, and run `npm ci`.
2. Check that `PAP_API_BASE_URL` in `.env` is the API the live site should use, and that `PAP_MEDIA_URL` is that API's media server (needed when it is not the dev one). The build reads both.
3. Sign in: `npx wrangler login`.
4. Deploy: `npm run cf:deploy`. It runs all the checks first and stops if one fails. See [Before a production release](docs/GIT_WORKFLOW.md#before-a-production-release).

**After every deploy**, open the home page and [`/api/health`](https://project-pap.pap-demo.workers.dev/api/health), which should show `{"status":"ok"}`.

### Roll back

1. Find the last good version: `npx wrangler deployments list`.
2. Put it back: `npx wrangler rollback <version-id>`.
3. Check the site as after a deploy.
4. Revert the bad pull request on `dev`. Otherwise the next merge deploys the fault again.

A rollback changes only the website, not the API or its data.
