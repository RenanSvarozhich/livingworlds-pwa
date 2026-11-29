/*
 * Writes the nginx variable `$preload_links`: for the built HTML shell, a `Link` header
 * value listing what it loads first (its stylesheets, its entry module and everything it
 * preloads), and nothing for any other file. Sent with the HTML, the header lets the
 * browser, or a proxy that answers with 103 Early Hints, start those downloads before the
 * HTML itself arrives.
 *
 *   bun docker/preload-links.ts dist/index.html > preload-links.conf
 */

const [htmlPath] = process.argv.slice(2)
if (!htmlPath) {
  console.error("usage: bun docker/preload-links.ts <index.html>")
  process.exit(1)
}

const links: string[] = []

/*
 * A preload is only reused when it matches the request the page makes later, CORS mode
 * included: a stylesheet or module script marked `crossorigin` (as Vite marks them), or
 * any font, is fetched in CORS mode, so its preload must say `crossorigin` too, or the
 * browser downloads it twice. `fetchpriority` is carried over as well.
 */
function add(el: HTMLRewriterTypes.Element, url: string, as: string) {
  const href = el.getAttribute(url)
  if (!href || /^[a-z]+:|^\/\//i.test(href)) return
  if (!/^[\w/.\-()~]+$/.test(href)) {
    throw new Error(`unexpected characters in ${href}`)
  }
  const type = el.getAttribute("type")
  const priority = el.getAttribute("fetchpriority")
  const params = [
    `<${href}>`,
    "rel=preload",
    `as=${as}`,
    ...(type && type !== "module" ? [`type="${type}"`] : []),
    ...(el.hasAttribute("crossorigin") || as === "font" ? ["crossorigin"] : []),
    ...(priority ? [`fetchpriority=${priority}`] : []),
  ]
  links.push(params.join("; "))
}

const rewriter = new HTMLRewriter()
  .on('link[rel="stylesheet"][href]', {
    element: (el) => add(el, "href", "style"),
  })
  .on('link[rel="preload"][as][href]', {
    element: (el) => add(el, "href", el.getAttribute("as")!),
  })
  .on('script[type="module"][src]', {
    element: (el) => add(el, "src", "script"),
  })
  // Chunks the entry module imports. `preload` rather than `modulepreload`, which proxies
  // do not relay as Early Hints; with `crossorigin` it matches the module fetch all the same.
  .on('link[rel="modulepreload"][href]', {
    element: (el) => add(el, "href", "script"),
  })

await rewriter.transform(new Response(Bun.file(htmlPath))).text()

if (links.length === 0) {
  throw new Error(`nothing to preload in ${htmlPath}`)
}

const header = links.join(", ")
// Single quotes, because quoted Link parameters (type="font/woff2") hold double ones; a
// `$` would be read by nginx as a variable.
if (/['$\\]/.test(header)) {
  throw new Error(`cannot quote for nginx: ${header}`)
}
console.log(`# Generated from the built index.html by docker/preload-links.ts.
map $uri $preload_links {
    default      "";
    /index.html  '${header}';
}`)
