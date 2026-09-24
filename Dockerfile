# syntax=docker/dockerfile:1

FROM node:24-alpine AS build
WORKDIR /app

# corepack plus the packageManager field pins pnpm, which is what stops a stray
# npm install from producing a second lockfile.
RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

# The prerenderer bakes absolute URLs (canonical, og:url, sitemap) into the
# generated HTML, so the origin is fixed at build time: one image belongs to one
# domain. A staging domain needs its own build, not a runtime variable.
ARG SITE_ORIGIN=https://bullethero.space
ENV SITE_ORIGIN=$SITE_ORIGIN
RUN pnpm build

# Game builds are not baked in: nginx serves /files/ from a host folder mounted
# at /srv/files, e.g. `docker run -v /srv/bullethero/files:/srv/files:ro ...`
# (deploy/compose.yaml does this). Without the mount /files/* is a plain 404.
FROM nginx:1.29-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
