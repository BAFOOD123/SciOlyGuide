import { Fragment, type ReactNode } from "react";
import type { DataTable, Figure } from "@sciolyguide/qbank";

/**
 * Minimal, safe inline markup for question text: **bold**, *italic*, `code`,
 * line breaks and blank-line paragraphs. Everything else is plain text.
 */
function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const key = `${keyBase}-${k++}`;
    if (tok.startsWith("**")) out.push(<strong key={key}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("`")) out.push(<code key={key} className="rounded bg-zinc-100 px-1 font-mono text-[0.9em] dark:bg-zinc-800">{tok.slice(1, -1)}</code>);
    else out.push(<em key={key}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const paras = text.split(/\n{2,}/);
  return (
    <div className={className}>
      {paras.map((p, i) => (
        <p key={i} className={i ? "mt-2" : undefined}>
          {p.split("\n").map((line, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              {inline(line, `${i}-${j}`)}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}

export function FigureView({ figure }: { figure: Figure }) {
  return (
    <figure className="my-3 overflow-x-auto rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-950">
      {figure.svg ? (
        // Authored, trusted SVG from the question bank (no user content).
        <div role="img" aria-label={figure.alt} className="qfig mx-auto max-w-full [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: figure.svg }} />
      ) : figure.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={figure.src} alt={figure.alt} className="mx-auto max-h-80 rounded-lg" loading="lazy" />
      ) : null}
      {(figure.caption || figure.credit) && (
        <figcaption className="mt-2 text-center text-xs text-zinc-500">
          {figure.caption}
          {figure.caption && figure.credit ? " · " : ""}
          {figure.credit}
        </figcaption>
      )}
    </figure>
  );
}

export function TableView({ table }: { table: DataTable }) {
  return (
    <div className="my-3 overflow-x-auto">
      <table className="min-w-full border-collapse text-sm">
        {table.caption && <caption className="mb-1 text-left text-xs text-zinc-500">{table.caption}</caption>}
        <thead>
          <tr>
            {table.head.map((h, i) => (
              <th key={i} className="border border-zinc-300 bg-zinc-100 px-2.5 py-1.5 text-left font-semibold dark:border-zinc-700 dark:bg-zinc-800">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className="border border-zinc-300 px-2.5 py-1.5 tabular-nums dark:border-zinc-700">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
