/**
 * Serves official test files through the app, so the reader never sends anyone
 * to another site. Only files in the test index are served ("d/<drive id>" or
 * "w/<wiki path>"); byte ranges are passed through so PDF.js can load big
 * packets a piece at a time, and responses are cached at the edge.
 */
import { servableFile } from "@/lib/official-tests";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

export async function GET(req: Request, ctx: { params: Promise<{ ref: string[] }> }) {
  const { ref } = await ctx.params;
  const path = ref.map((s) => safeDecode(s)).join("/");
  const upstreams = servableFile(path);
  if (!upstreams) return new Response("Not found", { status: 404 });

  const range = req.headers.get("range");
  let res: Response | null = null;
  let status = 502;
  for (const url of upstreams) {
    try {
      const r = await fetch(url, {
        headers: { ...(range ? { range } : {}), "user-agent": "Mozilla/5.0 (compatible; SciOlyGuide file reader)" },
        redirect: "follow",
        signal: AbortSignal.timeout(50_000),
      });
      // Drive answers quota, permission and wrong-kind problems with an HTML page, not the file.
      if (r.ok && !(r.headers.get("content-type") ?? "").startsWith("text/html")) {
        res = r;
        break;
      }
      if (r.status === 404) status = 404;
      await r.body?.cancel();
    } catch {
      // try the next source
    }
  }
  if (!res) return new Response("The file's host refused the download", { status });
  const upstreamType = res.headers.get("content-type") ?? "";

  const ext = /\.([a-z0-9]{2,5})$/i.exec(path)?.[1]?.toLowerCase();
  const headers = new Headers({
    "content-type": (ext && TYPES[ext]) || (upstreamType && upstreamType !== "application/octet-stream" ? upstreamType : "application/octet-stream"),
    "cache-control": "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400",
    // Only promise byte ranges when the source honours them (Docs exports don't).
    "accept-ranges": res.headers.get("accept-ranges") === "bytes" ? "bytes" : "none",
    "x-content-type-options": "nosniff",
    "content-disposition": "inline",
  });
  for (const h of ["content-length", "content-range", "etag", "last-modified"]) {
    const v = res.headers.get(h);
    if (v) headers.set(h, v);
  }
  return new Response(res.body, { status: res.status, headers });
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
