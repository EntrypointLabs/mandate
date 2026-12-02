import { copyFile, cp, mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { adaptMandate } from "./mandate.mjs";

const source = "https://cash.app/";
const cdn = "https://cash-f.squarecdn.com";
const hosted = process.argv.includes("--vercel");
const assetBase = hosted ? "/mandate-preview" : "";
const output = fileURLToPath(new URL(hosted ? "../public/mandate-preview/" : "./site/", import.meta.url));
const userAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function fetchPublishedAsset(url) {
  const response = await fetch(url, {
    headers: { "user-agent": userAgent, "accept-language": "en-US,en;q=0.9" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response;
}

const original = await (await fetchPublishedAsset(source)).text();
const build = original.match(/"buildId":"([a-f0-9]{40})"/)?.[1];
if (!build || !original.includes("The way money should work")) {
  throw new Error("The published Cash App homepage format changed.");
}

const prefix = `${cdn}/web/marketing/${build}`;
const assetLinks = [...new Set(
  [...original.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((url) => url.startsWith(`${prefix}/_next/static/`) && /\.(?:css|js)$/.test(url)),
)];
if (!assetLinks.some((url) => url.endsWith(".css"))) throw new Error("No published stylesheets were found.");

const downloaded = new Set();
async function localize(url) {
  if (downloaded.has(url)) return;
  downloaded.add(url);
  if (downloaded.size > 150) throw new Error("Unexpected number of homepage runtime dependencies.");
  const relative = url.slice(prefix.length + 1);
  if (!/^_next\/static\/[a-z0-9_-]+\/[a-z0-9_.~-]+\.(?:css|js)$/i.test(relative)) {
    throw new Error(`Unexpected asset path: ${relative}`);
  }
  const target = resolve(output, relative);
  const buffer = await (await fetchPublishedAsset(url)).arrayBuffer();
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, Buffer.from(buffer));
  if (relative.startsWith("_next/static/chunks/") && relative.endsWith(".js")) {
    const children = [...Buffer.from(buffer).toString().matchAll(/static\/chunks\/[a-z0-9_.~-]+\.(?:js|css)/gi)];
    await Promise.all(children.map(([child]) => localize(`${prefix}/_next/${child}`)));
  }
}

await Promise.all(assetLinks.map(localize));

let page = original
  .replace("<head>", `<head><script>globalThis.TURBOPACK_CHUNK_BASE_PATH = "${assetBase}/_next/";</script>`)
  .replace(/<script\b[^>]*\bid="coframe-setup"[^>]*>[\s\S]*?<\/script>/i, "")
  .replace(/"coframeEnabled":true/g, '"coframeEnabled":false')
  .replace(/"cash-frontend-marketing-gtm-visibility":true/g, '"cash-frontend-marketing-gtm-visibility":false')
  .replace(/"cash-frontend-marketing-refer-show-fullstory":true/g, '"cash-frontend-marketing-refer-show-fullstory":false')
  .replace("</head>", `<meta name="robots" content="noindex, nofollow"><script src="${assetBase}/preview-navigation.js" defer></script></head>`);

for (const url of assetLinks) {
  const localPath = assetBase + url.slice(prefix.length);
  page = page.replaceAll(`"${url}"`, `"${localPath}"`);
}

const reference = process.argv.includes("--reference");
if (hosted) {
  await copyFile(fileURLToPath(new URL("./navigation.js", import.meta.url)), join(output, "preview-navigation.js"));
}
if (!reference) {
  const media = join(output, "mandate-media");
  await cp(fileURLToPath(new URL("./media/", import.meta.url)), media, { recursive: true });
  await copyFile(fileURLToPath(new URL("../public/brand/base-square.svg", import.meta.url)), join(media, "base-square.svg"));
}
const app = hosted ? "" : new URL(process.env.MANDATE_PREVIEW_APP_ORIGIN ?? "http://127.0.0.1:3416").origin;
await writeFile(join(output, "index.html"), reference ? page : adaptMandate(page, app, `${assetBase}/mandate-media`));
console.log(`Assembled Cash App homepage build ${build} with ${downloaded.size} published scripts and stylesheets.`);
