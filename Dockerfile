# syntax=docker/dockerfile:1

FROM node:24-alpine AS build
WORKDIR /app

# corepack plus the packageManager field pins pnpm, which is what stops a stray
# npm install from producing a second lockfile.
RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

FROM nginx:1.29-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
