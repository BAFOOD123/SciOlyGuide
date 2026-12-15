// Copy the PDF.js worker and its data files (fonts, character maps, decoders)
// into public/pdfjs so the test reader can load them from the app's own origin.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pkg = dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json"));
const out = resolve(here, "../public/pdfjs");
mkdirSync(out, { recursive: true });
cpSync(resolve(pkg, "build/pdf.worker.min.mjs"), resolve(out, "pdf.worker.min.mjs"));
for (const dir of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
  if (existsSync(resolve(pkg, dir))) cpSync(resolve(pkg, dir), resolve(out, dir), { recursive: true });
}
console.log("✓ pdf.js assets → public/pdfjs");
