import { existsSync, readFileSync } from "node:fs";

const sitemap = readFileSync(new URL("../public/sitemap.xml", import.meta.url), "utf8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
if (!urls.length) throw new Error("The sitemap has no URLs.");
const origin = new URL(urls[0]).origin;
const live = process.argv.includes("--live");
const vercelServer = new URL("../.vercel/output/functions/__server.func/index.mjs", import.meta.url);
const nitroServer = new URL("../.output/server/index.mjs", import.meta.url);
const serverEntry = existsSync(vercelServer) ? vercelServer : existsSync(nitroServer) ? nitroServer : null;
if (!live && !serverEntry) {
  throw new Error("No built server entry found in .vercel/output or .output. Run npm run build first.");
}
const app = live ? null : (await import(serverEntry)).default;
const issues = [];
const titles = new Map();
const descriptions = new Map();
const linked = new Set();
const htmlTag = (html, name) => [...html.matchAll(new RegExp("<" + name + "\\b[^>]*>", "gi"))].map(match => match[0]);
const attr = (tag, name) => tag.match(new RegExp("\\s" + name + "=[\"']([^\"']*)[\"']", "i"))?.[1];
const get = async (url) => {
  if (app) return app.fetch(new Request(url), { waitUntil() {} });
  let error;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15000) });
      if (response.status < 500 || attempt === 1) return response;
      await response.body?.cancel();
    } catch (cause) {
      error = cause;
    }
  }
  throw error;
};
function check(condition, url, message) {
  if (!condition) issues.push(url + " " + message);
}
for (let offset = 0; offset < urls.length; offset += 4) {
  await Promise.all(urls.slice(offset, offset + 4).map(async url => {
    try {
      const response = await get(url);
      const html = await response.text();
      const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
      const meta = htmlTag(head, "meta");
      const canonical = htmlTag(head, "link").filter(tag => attr(tag, "rel") === "canonical");
      const title = head.match(/<title>([^<]+)<\/title>/i)?.[1];
      const description = meta.filter(tag => attr(tag, "name") === "description");
      check(response.status === 200 && response.headers.get("content-type")?.includes("text/html"), url, "requires an SSR HTML 200");
      check(canonical.length === 1 && attr(canonical[0], "href") === url, url, "requires one matching canonical");
      check(title && description.length === 1 && attr(description[0], "content"), url, "requires a title and one description");
      check(htmlTag(html, "h1").length === 1, url, "requires exactly one server-rendered H1");
      check(!response.headers.has("cf-mitigated"), url, "returned a Cloudflare challenge");
      const robotValues = meta.filter(tag => ["robots", "googlebot"].includes(attr(tag, "name")))
        .map(tag => attr(tag, "content"));
      check(![response.headers.get("x-robots-tag"), ...robotValues].some(value => /\b(noindex|none)\b/i.test(value ?? "")), url, "is marked noindex");
      for (const [value, map, label] of [[title, titles, "title"], [description[0] && attr(description[0], "content"), descriptions, "description"]]) {
        if (!value) continue;
        check(!map.has(value), url, "repeats the " + label + " of " + map.get(value));
        map.set(value, url);
      }
      for (const tag of htmlTag(html, "a")) {
        const href = attr(tag, "href");
        if (!href) continue;
        const target = new URL(href, url);
        if (target.origin === origin && target.pathname !== new URL(url).pathname) {
          linked.add(target.origin + target.pathname.replace(/\/$/, "") || origin + "/");
        }
      }
      for (const script of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
        try { JSON.parse(script[1]); } catch { check(false, url, "contains invalid JSON-LD"); }
      }
    } catch (error) {
      issues.push(url + " " + error.message);
    }
  }));
}
for (const url of urls) {
  check(url === origin + "/" || linked.has(url), url, "has no incoming link from another sitemap URL");
}
for (const path of ["/seo-regression-absent-19cb", "/blog/seo-regression-absent-19cb", "/stories/seo-regression-absent-19cb"]) {
  const response = await get(origin + path);
  check(response.status === 404, origin + path, "requires a genuine HTTP 404");
  await response.body?.cancel();
}
if (live) {
  const response = await get(origin + "/sitemap.xml");
  const liveXml = await response.text();
  check(response.status === 200 && response.headers.get("content-type")?.includes("xml") &&
    liveXml.replaceAll("\r\n", "\n").trim() === sitemap.replaceAll("\r\n", "\n").trim(),
    origin + "/sitemap.xml", "differs from the checked-in sitemap");
} else {
  const vercelSitemap = new URL("../.vercel/output/static/sitemap.xml", import.meta.url);
  const nitroSitemap = new URL("../.output/public/sitemap.xml", import.meta.url);
  const sitemapArtifact = existsSync(vercelSitemap) ? vercelSitemap : nitroSitemap;
  const artifact = readFileSync(sitemapArtifact, "utf8");
  check(artifact === sitemap, origin + "/sitemap.xml", "differs from the production build artifact");
}
if (issues.length) {
  console.error(issues.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Verified " + urls.length + " " + (live ? "live" : "built SSR") + " pages, sitemap and three missing routes.");
}

