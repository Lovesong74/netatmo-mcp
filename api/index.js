// Vercel Function entry: hands every request to the web-standard router in
// ../src/app.js. vercel.json rewrites every path here and passes the original
// path in the "__path" query parameter, which is put back before routing.

import { handle, MAX_BODY_BYTES } from "../src/app.js";

const NO_BODY = new Set(["GET", "HEAD", "OPTIONS"]);

function originalUrl(requestUrl) {
  const url = new URL(requestUrl);
  const path = url.searchParams.get("__path");
  if (path !== null) {
    url.searchParams.delete("__path");
    url.pathname = path.startsWith("/") ? path : `/${path}`;
  }
  return url;
}

const tooLarge = () =>
  new Response(JSON.stringify({ error: "request_too_large" }), {
    status: 413,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default {
  async fetch(request) {
    let body;
    if (!NO_BODY.has(request.method)) {
      if (Number(request.headers.get("content-length") || 0) > MAX_BODY_BYTES) return tooLarge();
      const buffer = await request.arrayBuffer();
      if (buffer.byteLength > MAX_BODY_BYTES) return tooLarge();
      if (buffer.byteLength) body = buffer;
    }
    return handle(new Request(originalUrl(request.url), { method: request.method, headers: request.headers, body }));
  },
};
