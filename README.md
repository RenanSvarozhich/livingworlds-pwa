# livingworlds-pwa

Living Worlds - PWA: Narrative Reality Platform

## Container

```bash
docker build -t livingworlds-pwa .
docker run --rm -p 8080:8080 livingworlds-pwa
```

The image serves the built app with nginx on port 8080 (`/healthz` for health checks).

| Variable       | Default | Purpose                                                                                                                                            |
| -------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `X_ROBOTS_TAG` | empty   | `X-Robots-Tag` header sent with every page. Set `noindex, nofollow` in preview environments to keep search engines out; leave empty in production. |

## License

This project is licensed under the GNU Affero General Public License v3.0 — see the [LICENSE](LICENSE) file for details.
