# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
WORKDIR /app
RUN npm install -g pnpm@11.28.5
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY fe/package.json ./fe/package.json
RUN pnpm install --frozen-lockfile --filter fe...
COPY fe ./fe

FROM base AS dev
WORKDIR /app/fe
EXPOSE 5173
CMD ["pnpm", "dev"]

FROM base AS test
CMD ["pnpm", "--filter", "fe", "test"]
