/* Minimal static file server for local preview: `bun serve.js` → http://127.0.0.1:5173 */

const root = import.meta.dir;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(process.env.PORT || 5173),
  async fetch(request) {
    const url = new URL(request.url);
    let path = decodeURIComponent(url.pathname);
    if (path.endsWith("/")) path += "index.html";

    const file = Bun.file(root + path);
    if (!(await file.exists())) {
      return new Response("Not found: " + path, { status: 404 });
    }

    const ext = path.slice(path.lastIndexOf(".")).toLowerCase();
    return new Response(file, {
      headers: {
        "content-type": MIME[ext] || "application/octet-stream",
        "cache-control": "no-store",
      },
    });
  },
});

console.log("Ape House running at http://127.0.0.1:" + server.port);
