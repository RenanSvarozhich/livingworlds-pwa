# syntax=docker/dockerfile:1

FROM oven/bun:1.4.5-slim AS build
WORKDIR /app

COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

COPY . .
ARG VITE_ACCOUNTS_URL=https://accounts-preview.livingworlds.app
ENV VITE_ACCOUNTS_URL=${VITE_ACCOUNTS_URL}
RUN bun run build && \
    bun docker/preload-links.ts dist/index.html > preload-links.conf && \
    find dist -type f \( \
      -name '*.html' -o -name '*.js' -o -name '*.mjs' -o -name '*.css' \
      -o -name '*.json' -o -name '*.webmanifest' -o -name '*.svg' \
      -o -name '*.txt' -o -name '*.xml' -o -name '*.ico' -o -name '*.map' \
    \) -exec gzip -9 -k {} +


FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

# Runtime settings, substituted into the nginx config template at startup (only these two):
# - X_ROBOTS_TAG: set it (e.g. "noindex, nofollow") in preview environments to keep search
#   engines out. Empty sends no X-Robots-Tag header.
# - CONTENT_SECURITY_POLICY: what pages may load and connect to. The default allows the
#   app's own files, images from anywhere (avatars) and HTTPS connections (the accounts
#   server). Extend it for scripts injected by a proxy, or for an accounts server on plain
#   HTTP; it must not contain double quotes. Empty sends no policy.
ENV X_ROBOTS_TAG="" \
    CONTENT_SECURITY_POLICY="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" \
    NGINX_ENVSUBST_FILTER="^(X_ROBOTS_TAG|CONTENT_SECURITY_POLICY)$"

COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
# Defines $preload_links for the server block; conf.d is included at the http level.
COPY --from=build /app/preload-links.conf /etc/nginx/conf.d/preload-links.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD ["wget", "-q", "--spider", "http://127.0.0.1:8080/healthz"]
