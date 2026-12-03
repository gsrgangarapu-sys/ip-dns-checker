/**
 * IndexNow Instant Submitter for DNSChecker.space
 * Submits all pages from public/sitemap.xml (or provided URLs) to Bing, Yandex, Seznam, and IndexNow endpoints.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const key = "d9f4e2a1b7c84e3a9f0b1c2d3e4f5a6b";
const host = "www.dnschecker.space";
const keyLocation = `https://${host}/${key}.txt`;

function getUrlsFromSitemap() {
  const sitemapPath = path.resolve(__dirname, '../public/sitemap.xml');
  if (fs.existsSync(sitemapPath)) {
    const xml = fs.readFileSync(sitemapPath, 'utf-8');
    const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].trim());
    if (urls.length > 0) return urls;
  }
  return [
    `https://${host}/`,
    `https://${host}/my-ip`,
    `https://${host}/lookup`,
    `https://${host}/dns`,
    `https://${host}/whois`,
    `https://${host}/ssl`,
    `https://${host}/blacklist`,
    `https://${host}/email`,
    `https://${host}/geo`,
    `https://${host}/headers`,
    `https://${host}/hosting`,
    `https://${host}/ports`,
    `https://${host}/tools`,
    `https://${host}/blog`,
    `https://${host}/sitemap`
  ];
}

export async function submitIndexNow(urls = getUrlsFromSitemap()) {
  const payload = {
    host,
    key,
    keyLocation,
    urlList: urls
  };

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload)
    });
    console.log(`IndexNow submission response status: ${res.status} (${res.statusText})`);
    console.log(`Submitted ${urls.length} URLs to IndexNow.`);
    return res.status;
  } catch (err) {
    console.error("IndexNow submission failed:", err.message);
    return null;
  }
}

if (process.argv[1] && process.argv[1].endsWith("indexnow.js")) {
  submitIndexNow();
}
