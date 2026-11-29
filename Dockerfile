# syntax=docker/dockerfile:1

FROM oven/bun:1.4.5-slim AS build
WORKDIR /app

COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

COPY . .
RUN bun run build && \
    bun docker/preload-links.ts dist/index.html > preload-links.conf && \
    find dist -type f \( \
      -name '*.html' -o -name '*.js' -o -name '*.mjs' -o -name '*.css' \
      -o -name '*.json' -o -name '*.webmanifest' -o -name '*.svg' \
      -o -name '*.txt' -o -name '*.xml' -o -name '*.ico' -o -name '*.map' \
    \) -exec gzip -9 -k {} +


FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

# Search engine indexing: set X_ROBOTS_TAG (e.g. "noindex, nofollow") in preview
# environments to send that X-Robots-Tag header on every page. Empty sends none.
# Only this variable is substituted into the nginx config template at startup.
ENV X_ROBOTS_TAG="" \
    NGINX_ENVSUBST_FILTER="^X_ROBOTS_TAG$"

COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/preload-links.conf /etc/nginx/preload-links.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD ["wget", "-q", "--spider", "http://127.0.0.1:8080/healthz"]
