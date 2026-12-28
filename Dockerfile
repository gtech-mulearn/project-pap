# syntax=docker/dockerfile:1
#
# Multi-stage Dockerfile for the Next.js app.
# Each "FROM ... AS <name>" below is a separate stage. Only the last stage
# ("runner") becomes the image you ship; the others are build-time helpers.
#
# Build the final image:     docker build -t project-pap .
# Build the staff console:   docker build --build-arg PAP_APP=console -t project-pap-console .
# Run only lint:             docker build --target lint .
# Run only tests:            docker build --target test .

# Pinned base image: exact Node version + exact Alpine version, so every
# build uses the same toolchain. Keep the Node major in sync with .nvmrc.
ARG NODE_IMAGE=node:22.22.0-alpine3.22


# ---------------------------------------------------------------------------
# Stage 1: deps — install ALL dependencies (including dev tools like ESLint,
# TypeScript and Tailwind, which lint/test/build need).
# ---------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS deps
# Some native Node packages expect glibc; this small shim makes them work on Alpine.
RUN apk add --no-cache libc6-compat
WORKDIR /app
# Copy ONLY the package files first. Docker caches this layer, so
# `npm ci` re-runs only when package.json / package-lock.json change,
# not every time you edit source code.
COPY package.json package-lock.json ./
# patch-package runs after `npm ci` (postinstall) and needs the patches folder.
COPY patches ./patches
# `npm ci` installs the exact versions from the lockfile (fails if out of sync).
# The cache mount keeps npm's download cache between builds to speed them up.
RUN --mount=type=cache,target=/root/.npm npm ci


# ---------------------------------------------------------------------------
# Stage 2: source — shared base: dependencies + source code.
# lint, test and build all start from here so the code is copied only once.
# ---------------------------------------------------------------------------
FROM deps AS source
ENV NEXT_TELEMETRY_DISABLED=1
# Now copy the source code (.dockerignore keeps junk and secrets out).
COPY . .


# ---------------------------------------------------------------------------
# Stage 3: lint — ESLint + TypeScript type-check.
# If either command fails, the whole `docker build` fails.
# ---------------------------------------------------------------------------
FROM source AS lint
RUN npm run lint && npm run typecheck
# Marker file: the build stage copies it, which forces this stage to run
# (BuildKit otherwise skips stages the final image doesn't depend on).
RUN touch /tmp/lint-passed


# ---------------------------------------------------------------------------
# Stage 4: test — run the test suite. A failing test fails the build.
# `--if-present` skips cleanly until a "test" script exists in package.json.
# ---------------------------------------------------------------------------
FROM source AS test
RUN npm run test --if-present
RUN touch /tmp/test-passed


# ---------------------------------------------------------------------------
# Stage 5: build — create the production build.
# ---------------------------------------------------------------------------
FROM source AS build
# These two COPY lines make the build WAIT for lint and test to pass.
# No passing checks = no marker files = no production image.
COPY --from=lint /tmp/lint-passed /tmp/
COPY --from=test /tmp/test-passed /tmp/
# Which app to build: "public" (the default, the public site) or "console"
# (the staff console, deployed on its own hostname). See next.config.ts.
ARG PAP_APP=public
ENV PAP_APP=${PAP_APP}
# Produces .next/standalone: a minimal server with only the node_modules
# it actually uses (enabled by `output: "standalone"` in next.config.ts).
RUN npm run build


# ---------------------------------------------------------------------------
# Stage 6: runner — the small final image that actually runs in production.
# It contains no source code, no dev dependencies and no build tools.
# ---------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    # Listen on all network interfaces so the container is reachable from outside.
    HOSTNAME=0.0.0.0

# Create an unprivileged user so the app does not run as root.
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

# Copy only the build output, owned by the non-root user.
COPY --from=build --chown=nextjs:nodejs /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

# Document the port the app listens on (publishing it is done at `docker run`).
EXPOSE 3000

# Every 30s, ask the app's /api/health endpoint if it's alive. After 3
# failures Docker marks the container "unhealthy" so the host can restart it.
# Uses Node's built-in fetch, so no extra tools (curl/wget) are needed.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Start the standalone Next.js server. Secrets/config come in as environment
# variables at RUN time (e.g. from .env via docker compose), never baked in.
CMD ["node", "server.js"]
