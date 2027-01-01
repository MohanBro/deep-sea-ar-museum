// serve.mjs shows the website on your own computer: node tools/serve.mjs [port]
// The automatic tests use it too.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = new URL("../", import.meta.url).pathname;
const PORT = Number(process.argv[2]) || 8000;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
  ".jpg": "image/jpeg", ".webp": "image/webp", ".glb": "model/gltf-binary", ".m4a": "audio/mp4", ".woff2": "font/woff2"
};

createServer(async (request, response) => {
  let path = normalize(decodeURIComponent(new URL(request.url, "http://localhost").pathname));
  if (path.endsWith("/")) { path += "index.html"; }
  try {
    const file = await readFile(join(ROOT, path));
    response.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream", "cache-control": "no-store" });
    response.end(file);
  } catch (error) {
    response.writeHead(404, { "content-type": "text/plain" });
    response.end("Not found");
  }
}).listen(PORT, () => console.log("Open http://localhost:" + PORT));
