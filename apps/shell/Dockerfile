# Build stage — run from monorepo root:
# docker build -f apps/shell/Dockerfile -t saas-support-shell .
FROM node:20-alpine AS builder

RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages ./packages
COPY apps ./apps
COPY tsconfig.base.json ./

RUN pnpm install --frozen-lockfile || pnpm install
RUN pnpm build:packages && pnpm --filter "@saas/*" build

FROM nginx:1.27-alpine

COPY apps/shell/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/shell/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
