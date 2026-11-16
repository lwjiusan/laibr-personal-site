// Range shim for the personal site.
// Cloudflare Workers static assets answer Range requests with a full 200 response,
// which makes <audio> report an empty seekable range, so progress dragging does nothing.
// This worker only runs for /assets/music/* and turns Range requests into real 206 slices.
// Everything else keeps being served straight from assets.

const AUDIO_PREFIX = "/assets/music/";

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const [, rawStart, rawEnd] = match;
  if (rawStart === "" && rawEnd === "") return null;

  let start;
  let end;
  if (rawStart === "") {
    // suffix range: last N bytes
    const suffix = Number(rawEnd);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === "" ? size - 1 : Number(rawEnd);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  if (end >= size) end = size - 1;
  if (start > end || start >= size) return { unsatisfiable: true };
  return { start, end };
}

function baseHeaders(assetResponse) {
  const headers = new Headers(assetResponse.headers);
  headers.set("Accept-Ranges", "bytes");
  headers.delete("Content-Encoding");
  headers.delete("Transfer-Encoding");
  return headers;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith(AUDIO_PREFIX)) {
      return env.ASSETS.fetch(request);
    }

    const rangeHeader = request.headers.get("Range");
    const assetRequest = new Request(url.toString(), { method: "GET" });
    const assetResponse = await env.ASSETS.fetch(assetRequest);

    if (!assetResponse.ok) return assetResponse;

    const body = await assetResponse.arrayBuffer();
    const size = body.byteLength;
    const headers = baseHeaders(assetResponse);
    headers.set("Content-Length", String(size));

    if (request.method === "HEAD") {
      return new Response(null, { status: 200, headers });
    }
    if (!rangeHeader) {
      return new Response(body, { status: 200, headers });
    }

    const range = parseRange(rangeHeader, size);
    if (!range) {
      return new Response(body, { status: 200, headers });
    }
    if (range.unsatisfiable) {
      const failed = new Headers(headers);
      failed.set("Content-Range", `bytes */${size}`);
      failed.delete("Content-Length");
      return new Response(null, { status: 416, headers: failed });
    }

    const slice = body.slice(range.start, range.end + 1);
    const partial = new Headers(headers);
    partial.set("Content-Range", `bytes ${range.start}-${range.end}/${size}`);
    partial.set("Content-Length", String(slice.byteLength));
    return new Response(slice, { status: 206, statusText: "Partial Content", headers: partial });
  },
};
