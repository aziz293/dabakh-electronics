# Deux images : « api » et « web » (voir compose.yml).
FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

FROM base AS build
RUN npm ci --include=dev --no-audit --no-fund
COPY apps apps

FROM build AS api-build
RUN npm run build -w api

FROM build AS web-build
# Lues à la compilation : changer de domaine demande de reconstruire l'image.
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL API_URL=http://api:4000
RUN npm run build -w web

FROM base AS api
RUN npm ci -w api --omit=dev --no-audit --no-fund
COPY apps/api/assets apps/api/assets
COPY --from=api-build /app/apps/api/dist apps/api/dist
RUN mkdir -p /data/uploads && chown -R node:node /data
ENV NODE_ENV=production UPLOAD_DIR=/data/uploads
WORKDIR /app/apps/api
USER node
CMD ["node", "dist/main.js"]

FROM base AS web
RUN npm ci -w web --omit=dev --no-audit --no-fund
COPY apps/web/next.config.ts apps/web/
COPY apps/web/assets apps/web/assets
COPY apps/web/public apps/web/public
COPY --from=web-build --chown=node:node /app/apps/web/.next apps/web/.next
ENV NODE_ENV=production API_URL=http://api:4000
WORKDIR /app/apps/web
USER node
CMD ["node", "/app/node_modules/next/dist/bin/next", "start", "-p", "3000"]
