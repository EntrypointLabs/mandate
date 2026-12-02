import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const directory = fileURLToPath(new URL("./site", import.meta.url));
const navigation = fileURLToPath(new URL("./navigation.js", import.meta.url));
const port = Number(process.argv[2] ?? "3411");
const cdn = "https://cash-f.squarecdn.com";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".webm": "video/webm",
  ".mp4": "video/mp4",
};
const csp = [
  "default-src 'none'",
  `script-src 'self' 'unsafe-inline' ${cdn}`,
  `style-src 'self' 'unsafe-inline' ${cdn}`,
  `img-src 'self' data: blob: ${cdn} https://images.ctfassets.net`,
  `font-src 'self' data: ${cdn}`,
  `media-src 'self' blob: ${cdn}`,
  `connect-src 'self' ${cdn}`,
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

function sendError(response, status, message) {
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  response.end(message);
}

async function serve(request, response) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    sendError(response, 405, "Method not allowed.");
    return;
  }
  const { pathname } = new URL(request.url, "http://localhost");
  const file = pathname === "/preview-navigation.js"
    ? navigation
    : resolve(directory, "." + (pathname === "/" ? "/index.html" : pathname));
  if (file !== navigation && !file.startsWith(directory + sep)) {
    sendError(response, 404, "Not found.");
    return;
  }

  const metadata = await stat(file).catch(() => null);
  const type = types[extname(file)];
  if (!metadata?.isFile() || !type) {
    sendError(response, 404, "Not found.");
    return;
  }

  response.writeHead(200, {
    "Content-Type": type,
    "Content-Length": metadata.size,
    "Content-Security-Policy": csp,
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  createReadStream(file).on("error", () => response.destroy()).pipe(response);
}

createServer((request, response) => {
  void serve(request, response).catch(() => {
    if (!response.headersSent) sendError(response, 500, "Preview failed to serve the file.");
    else response.destroy();
  });
}).listen(port, "127.0.0.1", () => {
  console.log(`Cash App homepage preview on http://localhost:${port}/`);
});
