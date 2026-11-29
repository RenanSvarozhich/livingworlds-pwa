# livingworlds-pwa

Living Worlds - PWA: Narrative Reality Platform

## Development

```bash
bun install
bun run dev
```

To sign in against a local accounts server, copy `.env.example` to `.env.local` and set
`VITE_ACCOUNTS_URL=/` with `ACCOUNTS_PROXY_TARGET` pointing at it: the dev server then
forwards the accounts paths, so the app reaches accounts on its own origin (also through a
tunnel listed in `DEV_ALLOWED_HOSTS`). The accounts server must trust the app's origin.

## Container

```bash
docker build -t livingworlds-pwa .
docker run --rm -p 8080:8080 livingworlds-pwa
```

The image serves the built app with nginx on port 8080 (`/healthz` for health checks).

| Variable                  | Default                                     | Purpose                                                                                                                                                                                                                                                                       |
| ------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_ACCOUNTS_URL`       | `https://accounts-preview.livingworlds.app` | Build-time accounts server URL (`--build-arg` when building the image, `.env.local` in development). Production builds use `https://accounts.livingworlds.app`.                                                                                                               |
| `X_ROBOTS_TAG`            | empty                                       | `X-Robots-Tag` header sent with every response. Set `noindex, nofollow` in preview environments to keep search engines out; leave empty in production.                                                                                                                        |
| `CONTENT_SECURITY_POLICY` | see `Dockerfile`                            | `Content-Security-Policy` header sent with every response. The default allows the app's own scripts, styles and fonts, images from anywhere, and HTTPS connections. Extend it if a proxy in front injects scripts, or for an accounts server on plain HTTP. Empty sends none. |

## Structure

`src/modules/<project>/<crate>` mirrors the backend projects and their crates (for example
`src/modules/accounts/oauth` for the accounts server's `oauth` crate): API clients, hooks and
pages live there, next to their tests. Files under `src/routes` only bind a URL to a page.

## License

This project is licensed under the GNU Affero General Public License v3.0 — see the [LICENSE](LICENSE) file for details.
