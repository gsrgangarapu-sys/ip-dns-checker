import { readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

const site = "https://www.dnschecker.space";
const core = ["/","/my-ip","/lookup","/dns","/whois","/ssl","/blacklist","/email","/geo","/headers","/hosting","/ports","/tools","/blog","/sitemap","/editorial-policy"];
const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");

function readEntries(file, name) {
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (source.parseDiagnostics.length) throw new Error('Cannot parse ' + file);
  const declaration = source.statements
    .filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations])
    .find(item => item.name.getText(source) === name);
  if (!declaration?.initializer || !ts.isArrayLiteralExpression(declaration.initializer)) {
    throw new Error('Missing ' + name + ' in ' + file);
  }
  return declaration.initializer.elements.map(entry => {
    if (!ts.isObjectLiteralExpression(entry)) throw new Error('Expected a catalog entry in ' + file);
    return Object.fromEntries(entry.properties
      .filter(prop => ts.isPropertyAssignment(prop) && ts.isStringLiteral(prop.initializer))
      .map(prop => [prop.name.getText(source), prop.initializer.text]));
  });
}

const entries = core.map(path => ({ path, lastmod: path === "/editorial-policy" ? "2026-12-03" : undefined }));
for (const article of readEntries("../src/data/blogArticles.tsx", "ALL_ARTICLES")) {
  if (article.status === "published") {
    entries.push({ path: '/blog/' + article.slug, lastmod: article.updatedDate });
  }
}

const seen = new Set();
const rows = entries.map(({ path, lastmod }) => {
  if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(path) || path.endsWith("/undefined") || seen.has(path)) {
    throw new Error('Invalid or repeated sitemap path: ' + path);
  }
  seen.add(path);
  if (lastmod && (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod) ||
      Number.isNaN(Date.parse(lastmod)) || new Date(lastmod).toISOString().slice(0, 10) !== lastmod)) {
    throw new Error('Invalid content modification date: ' + path);
  }
  return '  <url>\n    <loc>' + site + path + '</loc>\n' +
    (lastmod ? '    <lastmod>' + lastmod + '</lastmod>\n' : '') + '  </url>';
});
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  rows.join('\n') + '\n</urlset>\n';
const target = new URL("../public/sitemap.xml", import.meta.url);
if (process.argv.includes("--check")) {
  if (readFileSync(target, "utf8").replaceAll("\r\n", "\n") !== xml) {
    throw new Error("Sitemap is stale. Run npm run seo:sitemap and commit the result.");
  }
} else {
  writeFileSync(target, xml, "utf8");
}
console.log(seen.size + " canonical sitemap entries");

