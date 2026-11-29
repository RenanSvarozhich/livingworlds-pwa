import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"

/*
 * The browser only finds a font once the stylesheet that names it has loaded, so the
 * font would wait for the HTML and then the CSS. Preloading the Latin cut of Inter (the
 * one nearly every page needs; the other subsets load on demand through unicode-range)
 * fetches it alongside the CSS instead. Its file name carries a content hash, so the
 * link is written after the bundle exists.
 */
function preloadLatinFont(): Plugin {
  const prefix = "assets/inter-latin-opsz-normal-"
  let base = "/"

  return {
    name: "preload-latin-font",
    apply: "build",
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: "post",
      handler(_html, { bundle }) {
        const font = Object.keys(bundle ?? {}).find(
          (fileName) =>
            fileName.startsWith(prefix) && fileName.endsWith(".woff2")
        )
        if (!font) {
          throw new Error(
            `preload-latin-font: no ${prefix}*.woff2 in the bundle`
          )
        }
        return [
          {
            tag: "link",
            attrs: {
              rel: "preload",
              as: "font",
              type: "font/woff2",
              href: `${base}${font}`,
              crossorigin: true,
            },
            injectTo: "head",
          },
        ]
      },
    },
  }
}

/** Paths the accounts server answers, forwarded by the dev server when asked to. */
const ACCOUNTS_PATHS = ["/api/oauth", "/api/users", "/api/health"]

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Development-only settings, read from `.env.local` (see `.env.example`).
  const env = loadEnv(mode, import.meta.dirname, "")
  const accountsTarget = env.ACCOUNTS_PROXY_TARGET?.trim()
  const port = Number(env.DEV_PORT) || undefined

  return {
    plugins: [
      tanstackRouter({
        target: "react",
        autoCodeSplitting: true,
        routesDirectory: "./src/routes",
        generatedRouteTree: "./src/router/route-tree.gen.ts",
        routeFileIgnorePattern: "\\.test\\.(ts|tsx)$",
      }),
      react(),
      tailwindcss(),
      preloadLatinFont(),
    ],
    resolve: {
      alias: {
        "@": resolve(import.meta.dirname, "./src"),
      },
    },
    server: {
      host: env.DEV_HOST?.trim() || undefined,
      port,
      strictPort: port !== undefined,
      allowedHosts: env.DEV_ALLOWED_HOSTS?.split(",")
        .map((host) => host.trim())
        .filter(Boolean),
      // Lets the app reach a local accounts server on its own origin (`VITE_ACCOUNTS_URL=/`),
      // so sign-in works the same on localhost and through a tunnel to it.
      proxy: accountsTarget
        ? Object.fromEntries(
            ACCOUNTS_PATHS.map((path) => [path, { target: accountsTarget }])
          )
        : undefined,
    },
    build: {
      // The source is public (AGPL), so the maps are published too: stack traces and
      // DevTools then point at real files and lines.
      sourcemap: true,
      rolldownOptions: {
        output: {
          // Libraries change far less often than the app. In a file of their own, a
          // deploy that only touches app code leaves them cached in returning browsers.
          codeSplitting: {
            groups: [{ name: "vendor", test: /node_modules/ }],
          },
        },
      },
    },
  }
})
