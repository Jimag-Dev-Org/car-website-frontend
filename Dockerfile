# syntax=docker/dockerfile:1

FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# NEXT_PUBLIC_* is compiled into the client bundle here and is fixed for the
# life of the image — no ConfigMap can change it later. This is the only place
# the browser's API base can be set.
#
# The default is relative, which works for any host the app is served from,
# because the Ingress routes /api to inventory-svc on the same origin.
ARG NEXT_PUBLIC_API_BASE=/api
ARG NEXT_PUBLIC_IMAGE_BASE
ARG NEXT_PUBLIC_SITE_NAME="Jimag Autos Marketplace"
ENV NEXT_PUBLIC_API_BASE=$NEXT_PUBLIC_API_BASE \
    NEXT_PUBLIC_IMAGE_BASE=$NEXT_PUBLIC_IMAGE_BASE \
    NEXT_PUBLIC_SITE_NAME=$NEXT_PUBLIC_SITE_NAME \
    NEXT_TELEMETRY_DISABLED=1

RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# node:20-alpine already ships a `node` user at uid 1000, which is what the
# pod's runAsUser expects. Creating one would shadow it.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static

# next start writes its incremental cache here. With a read-only root
# filesystem the pod mounts an emptyDir over it; this makes the directory exist
# and be writable when run outside Kubernetes.
RUN mkdir -p .next/cache && chown -R node:node .next

USER node
EXPOSE 3000

# standalone emits its own server; `next start` is not present in this image.
CMD ["node", "server.js"]
