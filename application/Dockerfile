# syntax=docker/dockerfile:1

# ---- deps: залежності за lockfile ----
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# postinstall (nuxt prepare) тут не потрібен — збірка підготує .nuxt сама
RUN npm ci --ignore-scripts

# ---- source: залежності + код; використовується сервісом migrate (drizzle-kit, tsx) ----
FROM deps AS source
COPY . .

# ---- build: прод-збірка Nuxt ----
FROM source AS build
RUN npm run build

# ---- runtime: лише зібраний сервер, без dev-залежностей ----
FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000
COPY --from=build --chown=node:node /app/.output ./.output
# Каталог для тому uploads: порожній іменований том при першому підключенні переймає власника node
RUN mkdir -p /app/uploads && chown node:node /app/uploads
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
