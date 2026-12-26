FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM deps AS build
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 BUILD_STANDALONE=1
RUN npm run build \
  && npx esbuild scripts/migrate.ts scripts/reset-password.ts \
    --bundle --platform=node --format=cjs --outdir=dist --out-extension:.js=.cjs

FROM node:24-alpine
RUN apk add --no-cache tzdata
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3004
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/dist ./
COPY --from=build /app/drizzle ./drizzle
USER node
EXPOSE 3004
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO /dev/null http://127.0.0.1:3004/api/health || exit 1
CMD ["sh", "-c", "node migrate.cjs && exec node server.js"]
