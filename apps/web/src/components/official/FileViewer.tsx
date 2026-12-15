"use client";

/**
 * The app's own reader for official test files: PDFs drawn with PDF.js (with a
 * selectable text layer, so the browser's Find works), Word files rendered in
 * the page, and images. Files come through the app's /api/files pass-through
 * (or straight from Google Drive as a fallback), so nobody is sent to another
 * site to read a test.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KIND_LABEL, type OfficialFile } from "@/lib/official-tests-shared";

type Pdfjs = typeof import("pdfjs-dist");
type PdfDoc = import("pdfjs-dist").PDFDocumentProxy;

let pdfjsPromise: Promise<Pdfjs> | null = null;
function loadPdfjs(): Promise<Pdfjs> {
  pdfjsPromise ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
    return m;
  });
  return pdfjsPromise;
}

const PDF_OPTS = {
  cMapUrl: "/pdfjs/cmaps/",
  cMapPacked: true,
  standardFontDataUrl: "/pdfjs/standard_fonts/",
  wasmUrl: "/pdfjs/wasm/",
  iccUrl: "/pdfjs/iccs/",
  rangeChunkSize: 1 << 18,
  isEvalSupported: false,
  withCredentials: false,
};

/**
 * Where to fetch a file from, best first: the app's own pass-through (same
 * origin, cached at the edge), then Drive directly from the browser, which can
 * still work when Drive is rate-limiting the server.
 */
const urlsFor = (f: OfficialFile) => [f.src, f.direct].filter((u): u is string => !!u);

export function FileViewer({ files, className = "", empty }: { files: OfficialFile[]; className?: string; empty?: React.ReactNode }) {
  const [i, setI] = useState(0);
  const f = files[Math.min(i, files.length - 1)];
  const labels = useMemo(
    () =>
      files.map((x) => {
        const same = files.filter((y) => y.kind === x.kind);
        return same.length > 1 ? `${KIND_LABEL[x.kind]} ${same.indexOf(x) + 1}` : KIND_LABEL[x.kind];
      }),
    [files],
  );

  if (!f) return <div className={`rounded-2xl bg-zinc-100 p-6 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400 ${className}`}>{empty ?? "No files to show."}</div>;

  return (
    <div className={`flex min-h-0 flex-col overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-900 ${className}`}>
      <Document key={f.src ?? f.url} file={f} tabs={files.length > 1 ? <Segmented labels={labels} value={i} onChange={setI} names={files.map((x) => x.name)} /> : <span className="truncate text-sm font-medium text-zinc-700 dark:text-zinc-300" title={f.name}>{labels[0]}</span>} />
    </div>
  );
}

function Segmented({ labels, value, onChange, names }: { labels: string[]; value: number; onChange: (i: number) => void; names: string[] }) {
  return (
    <div className="flex min-w-0 gap-0.5 overflow-x-auto rounded-lg bg-black/[0.06] p-0.5 dark:bg-white/10" role="tablist" aria-label="Test files">
      {labels.map((l, k) => (
        <button
          key={k}
          role="tab"
          aria-selected={k === value}
          title={names[k]}
          onClick={() => onChange(k)}
          className={`shrink-0 rounded-md px-3 py-1 text-[13px] font-medium transition ${
            k === value ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-600 dark:text-white" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------ one file ------------------------------------ */

type Loaded =
  | { kind: "pdf"; doc: PdfDoc; pdfjs: Pdfjs }
  | { kind: "docx"; data: ArrayBuffer }
  | { kind: "image"; url: string }
  | { kind: "error"; message: string };

function Document({ file, tabs }: { file: OfficialFile; tabs: React.ReactNode }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let doc: PdfDoc | null = null;
    let objectUrl: string | null = null;
    setLoaded(null);
    setProgress(null);
    (async () => {
      if (!file.view) throw new Error("This kind of file can't be shown in the app.");
      const urls = urlsFor(file);
      if (file.view === "pdf") {
        const pdfjs = await loadPdfjs();
        let lastErr: unknown;
        for (const url of urls) {
          const task = pdfjs.getDocument({ url, ...PDF_OPTS });
          task.onProgress = ({ loaded: l, total }: { loaded: number; total: number }) => !cancelled && total && setProgress(Math.min(99, Math.round((100 * l) / total)));
          try {
            doc = await task.promise;
            break;
          } catch (e) {
            lastErr = e;
            await task.destroy().catch(() => {});
          }
        }
        if (!doc) throw lastErr ?? new Error("The file didn't load.");
        if (!cancelled) setLoaded({ kind: "pdf", doc, pdfjs });
        return;
      }
      const data = await fetchFirst(urls, (p) => !cancelled && setProgress(p));
      const sniffed = file.view === "auto" ? sniff(data) : file.view;
      if (sniffed === "pdf") {
        const pdfjs = await loadPdfjs();
        doc = await pdfjs.getDocument({ data: new Uint8Array(data), ...PDF_OPTS }).promise;
        if (!cancelled) setLoaded({ kind: "pdf", doc, pdfjs });
      } else if (sniffed === "docx") {
        if (!cancelled) setLoaded({ kind: "docx", data });
      } else if (sniffed === "image") {
        objectUrl = URL.createObjectURL(new Blob([data]));
        if (!cancelled) setLoaded({ kind: "image", url: objectUrl });
      } else throw new Error("This kind of file can't be shown in the app.");
    })().catch((e: unknown) => {
      if (!cancelled) setLoaded({ kind: "error", message: e instanceof Error && e.message.length < 120 ? e.message : "The file didn't load." });
    });
    return () => {
      cancelled = true;
      doc?.loadingTask.destroy().catch(() => {});
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file, attempt]);

  const download = file.src ? (
    <a href={file.src} download={file.name} className="icon-btn" title="Download" aria-label={`Download ${file.name}`}>
      <DownloadIcon />
    </a>
  ) : null;

  if (loaded?.kind === "pdf") return <PdfPages doc={loaded.doc} pdfjs={loaded.pdfjs} tabs={tabs} extra={download} />;

  return (
    <>
      <Toolbar tabs={tabs}>{download}</Toolbar>
      <div className="flex min-h-0 flex-1 flex-col overflow-auto">
        {!loaded ? (
          <Loading progress={progress} />
        ) : loaded.kind === "error" ? (
          <div className="m-auto max-w-sm space-y-3 p-6 text-center text-sm">
            <p className="font-medium text-zinc-800 dark:text-zinc-100">{loaded.message}</p>
            <p className="text-zinc-500">Google Drive sometimes limits downloads of popular files for a while. Try again in a minute.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button className="btn btn-primary" onClick={() => setAttempt((a) => a + 1)}>
                Try again
              </button>
              <a className="btn btn-secondary" href={file.url} target="_blank" rel="noreferrer">
                Open the original
              </a>
            </div>
          </div>
        ) : loaded.kind === "docx" ? (
          <DocxPages data={loaded.data} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={loaded.url} alt={file.name} className="mx-auto my-4 h-auto max-w-[calc(100%-2rem)] rounded-md bg-white shadow-sm" />
        )}
      </div>
    </>
  );
}

function Toolbar({ tabs, children }: { tabs: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-12 items-center gap-2 border-b border-black/[0.06] bg-white/80 px-2 py-1.5 backdrop-blur-xl dark:border-white/[0.08] dark:bg-zinc-800/80">
      <div className="min-w-0 flex-1">{tabs}</div>
      <div className="flex shrink-0 items-center gap-0.5">{children}</div>
    </div>
  );
}

function Loading({ progress }: { progress: number | null }) {
  return (
    <div className="m-auto flex w-56 flex-col items-center gap-3 p-8 text-sm text-zinc-500" role="status">
      <span>Loading{progress ? ` · ${progress}%` : "…"}</span>
      <span className="h-1 w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/10">
        <span className="block h-full rounded-full bg-brand-600 transition-[width] duration-300" style={{ width: `${progress ?? 12}%` }} />
      </span>
    </div>
  );
}

async function fetchFirst(urls: string[], onProgress: (p: number) => void): Promise<ArrayBuffer> {
  let lastErr: unknown = new Error("The file didn't load.");
  // A second try skips the browser cache: a full disk cache fails big downloads outright.
  for (const [url, cache] of urls.flatMap((u) => [[u, "default"], [u, "no-store"]] as const)) {
    try {
      const res = await fetch(url, { credentials: "omit", cache });
      if (!res.ok || (res.headers.get("content-type") ?? "").startsWith("text/html")) throw new Error("The file didn't load.");
      const total = Number(res.headers.get("content-length")) || 0;
      if (!res.body || !total) return await res.arrayBuffer();
      const reader = res.body.getReader();
      const parts: Uint8Array[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        onProgress(Math.min(99, Math.round((100 * got) / total)));
      }
      const out = new Uint8Array(got);
      let o = 0;
      for (const p of parts) {
        out.set(p, o);
        o += p.length;
      }
      return out.buffer;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

function sniff(buf: ArrayBuffer): "pdf" | "docx" | "image" | null {
  const b = new Uint8Array(buf.slice(0, 8));
  const s = String.fromCharCode(...b);
  if (s.startsWith("%PDF")) return "pdf";
  if (s.startsWith("PK")) return "docx";
  if (b[0] === 0x89 && s.slice(1, 4) === "PNG") return "image";
  if (b[0] === 0xff && b[1] === 0xd8) return "image";
  if (s.startsWith("GIF8") || s.startsWith("RIFF")) return "image";
  return null;
}

/* ------------------------------------ PDF ------------------------------------ */

const GAP = 12;
const PAD = 16;

function PdfPages({ doc, pdfjs, tabs, extra }: { doc: PdfDoc; pdfjs: Pdfjs; tabs: React.ReactNode; extra: React.ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<{ w: number; h: number }[] | null>(null);
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState<"fit" | number>("fit");
  const [current, setCurrent] = useState(1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const out: { w: number; h: number }[] = [];
      const first = (await doc.getPage(1)).getViewport({ scale: 1 });
      // Fill with the first page's size, then correct as the rest load.
      for (let n = 1; n <= doc.numPages; n++) out.push({ w: first.width, h: first.height });
      if (!cancelled) setSizes([...out]);
      for (let n = 2; n <= doc.numPages; n++) {
        const v = (await doc.getPage(n)).getViewport({ scale: 1 });
        out[n - 1] = { w: v.width, h: v.height };
      }
      if (!cancelled) setSizes([...out]);
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [doc]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const maxW = sizes ? Math.max(...sizes.map((s) => s.w)) : 612;
  const fit = width ? Math.max(0.3, (width - 2 * PAD) / maxW) : 1;
  const scale = zoom === "fit" ? Math.min(fit, 2.2) : zoom;

  const tops = useMemo(() => {
    if (!sizes) return [];
    const t: number[] = [];
    let y = PAD;
    for (const s of sizes) {
      t.push(y);
      y += s.h * scale + GAP;
    }
    return t;
  }, [sizes, scale]);

  const onScroll = useCallback(() => {
    const el = scroller.current;
    if (!el || !tops.length) return;
    const probe = el.scrollTop + el.clientHeight / 3;
    let n = 1;
    for (let k = 0; k < tops.length; k++) if (tops[k]! <= probe) n = k + 1;
    setCurrent(n);
  }, [tops]);

  // Keep the reading position when zooming.
  const prevScale = useRef(scale);
  useEffect(() => {
    const el = scroller.current;
    if (el && prevScale.current !== scale) el.scrollTop = (el.scrollTop * scale) / prevScale.current;
    prevScale.current = scale;
  }, [scale]);

  const step = (dir: 1 | -1) => setZoom(Math.max(0.4, Math.min(4, +(scale * (dir > 0 ? 1.2 : 1 / 1.2)).toFixed(3))));

  return (
    <>
      <Toolbar tabs={tabs}>
        <span className="hidden px-2 text-[13px] tabular-nums text-zinc-500 sm:inline" aria-live="off">
          {current} / {doc.numPages}
        </span>
        <button className="icon-btn" onClick={() => step(-1)} aria-label="Zoom out" title="Zoom out">
          <MinusIcon />
        </button>
        <button
          className={`icon-btn w-auto px-2 text-[13px] font-medium tabular-nums ${zoom === "fit" ? "text-brand-600 dark:text-brand-400" : ""}`}
          onClick={() => setZoom("fit")}
          title="Fit to width"
        >
          {Math.round(scale * 100)}%
        </button>
        <button className="icon-btn" onClick={() => step(1)} aria-label="Zoom in" title="Zoom in">
          <PlusIcon />
        </button>
        {extra}
      </Toolbar>
      <div ref={scroller} onScroll={onScroll} className="relative min-h-0 flex-1 overflow-auto overscroll-contain" tabIndex={0} aria-label={`Document, ${doc.numPages} pages`}>
        {sizes && width > 0 ? (
          <div className="mx-auto" style={{ width: Math.max(...sizes.map((s) => s.w * scale)) + 2 * PAD, padding: PAD }}>
            {sizes.map((s, k) => (
              <PdfPage key={k} doc={doc} pdfjs={pdfjs} n={k + 1} w={s.w} h={s.h} scale={scale} root={scroller} />
            ))}
          </div>
        ) : (
          <Loading progress={null} />
        )}
      </div>
    </>
  );
}

function PdfPage({ doc, pdfjs, n, w, h, scale, root }: { doc: PdfDoc; pdfjs: Pdfjs; n: number; w: number; h: number; scale: number; root: React.RefObject<HTMLDivElement | null> }) {
  const box = useRef<HTMLDivElement>(null);
  const canvasHolder = useRef<HTMLDivElement>(null);
  const textHolder = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e!.isIntersecting), { root: root.current, rootMargin: "150% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [root]);

  useEffect(() => {
    if (!near) {
      // Far from view: drop the bitmap so long packets stay light on memory.
      canvasHolder.current?.replaceChildren();
      textHolder.current?.replaceChildren();
      return;
    }
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    let textLayer: { cancel: () => void } | null = null;
    (async () => {
      const page = await doc.getPage(n);
      if (cancelled) return;
      const viewport = page.getViewport({ scale });
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      canvas.className = "block";
      renderTask = page.render({ canvas, viewport, transform: dpr === 1 ? undefined : [dpr, 0, 0, dpr, 0, 0] });
      await renderTask.promise;
      if (cancelled) return;
      canvasHolder.current?.replaceChildren(canvas);
      const layer = document.createElement("div");
      layer.className = "textLayer";
      textHolder.current?.replaceChildren(layer);
      const tl = new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container: layer, viewport });
      textLayer = tl;
      await tl.render();
    })().catch(() => {});
    return () => {
      cancelled = true;
      renderTask?.cancel();
      textLayer?.cancel();
    };
  }, [near, doc, pdfjs, n, scale]);

  return (
    <div
      ref={box}
      className="relative mx-auto bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.08)]"
      style={{ width: w * scale, height: h * scale, marginBottom: GAP, ["--scale-factor" as string]: scale, ["--total-scale-factor" as string]: scale, ["--user-unit" as string]: 1 }}
      aria-label={`Page ${n}`}
      role="img"
    >
      <div ref={canvasHolder} className="absolute inset-0" />
      <div ref={textHolder} className="absolute inset-0" />
    </div>
  );
}

/* ------------------------------------ Word ------------------------------------ */

function DocxPages({ data }: { data: ArrayBuffer }) {
  const host = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cancelled = false;
    (async () => {
      const { renderAsync } = await import("docx-preview");
      if (cancelled) return;
      await renderAsync(data, el, undefined, { className: "docx", inWrapper: true, breakPages: true, useBase64URL: true, ignoreLastRenderedPageBreak: false });
      if (cancelled) return;
      const page = el.querySelector<HTMLElement>("section.docx");
      const fitTo = el.parentElement?.clientWidth ?? 0;
      if (page && fitTo) setZoom(Math.min(1, (fitTo - 2 * PAD) / page.offsetWidth));
    })().catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
      el.replaceChildren();
    };
  }, [data]);

  if (error) return <p className="m-auto p-6 text-sm text-zinc-500">This Word file couldn&apos;t be shown. Use the download button above.</p>;
  return <div ref={host} className="docx-host" style={{ zoom }} />;
}

/* ------------------------------------ icons ------------------------------------ */

const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);
const MinusIcon = () => (
  <Svg>
    <path d="M5 10h10" />
  </Svg>
);
const PlusIcon = () => (
  <Svg>
    <path d="M10 5v10M5 10h10" />
  </Svg>
);
const DownloadIcon = () => (
  <Svg>
    <path d="M10 3.5v9m0 0-3.5-3.5M10 12.5l3.5-3.5M4 15.5h12" />
  </Svg>
);
