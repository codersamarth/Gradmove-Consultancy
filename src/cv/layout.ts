// Turns a CV into positioned text. The preview and the PDF both draw this result,
// so what people see is what they download. Units are PDF points, y runs downwards.
import { extraFields, sectionTitles, sections, type Cv, type Entry } from './model';
import { stripBullet, toPrintable } from './text';

export type Face = 'regular' | 'bold' | 'italic';
export type Measure = (text: string, face: Face, size: number) => number;
export interface TextOp { kind: 'text'; x: number; y: number; text: string; face: Face; size: number; width: number; href?: string }
export interface RuleOp { kind: 'rule'; x: number; y: number; width: number }
export type Op = TextOp | RuleOp;
export interface Layout { pages: Op[][]; size: number }

export const page = { width: 595.28, height: 841.89 };
const largest = 10.5;
const smallest = 9;

/** How tightly a CV is set. Full CVs step down through these before the type gets smaller. */
interface Fit { air: number; leading: number; side: number; top: number }
const fits: Fit[] = [
  { air: 1.25, leading: 1.25, side: 48, top: 44 },
  { air: 1, leading: 1.2, side: 46, top: 40 },
  { air: 0.75, leading: 1.14, side: 42, top: 34 },
];
const tightest: Fit = { air: 0.55, leading: 1.1, side: 38, top: 28 };

type Run = { text: string; face: Face };
/** A group of lines that must not be split across pages. */
interface Block { before: number; height: number; ops: Op[] }

function wrap(runs: Run[], size: number, first: number, measure: Measure): Run[][] {
  const lines: Run[][] = [[]];
  let used = 0;
  const push = (text: string, face: Face, width: number) => {
    const line = lines[lines.length - 1];
    const last = line[line.length - 1];
    if (last?.face === face) last.text += text;
    else line.push({ text, face });
    used += width;
  };
  for (const run of runs) {
    for (const token of run.text.split(/(?<= )/)) {
      const bare = token.trimEnd();
      if (used > 0 && used + measure(bare, run.face, size) > first) {
        lines.push([]);
        used = 0;
      }
      // A single word wider than the line, such as a long web address.
      let rest = token;
      while (measure(rest.trimEnd(), run.face, size) > first) {
        const chars = [...rest];
        let n = chars.length - 1;
        while (n > 1 && measure(chars.slice(0, n).join(''), run.face, size) > first) n--;
        push(chars.slice(0, n).join(''), run.face, first);
        rest = chars.slice(n).join('');
        lines.push([]);
        used = 0;
      }
      push(rest, run.face, measure(rest, run.face, size));
    }
  }
  for (const line of lines) {
    const last = line[line.length - 1];
    if (last) last.text = last.text.trimEnd();
  }
  return lines.filter((l) => l.some((r) => r.text));
}

function linkFor(raw: string): string | undefined {
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return url.hostname.includes('.') ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function build(cv: Cv, size: number, { air, leading, side: margin }: Fit, measure: Measure): Block[] {
  const width = page.width - margin * 2;
  const line = size * leading;
  const blocks: Block[] = [];

  const text = (t: string, face: Face, x: number, y: number, s = size, href?: string): TextOp =>
    ({ kind: 'text', x, y, text: t, face, size: s, width: measure(t, face, s), href });

  const paragraph = (runs: Run[], indent: number, y: number): { ops: Op[]; lines: number } => {
    const lines = wrap(runs, size, width - indent, measure);
    const ops: Op[] = [];
    lines.forEach((l, i) => {
      let x = margin + indent;
      for (const r of l) {
        const op = text(r.text, r.face, x, y + line * i);
        ops.push(op);
        x += op.width;
      }
    });
    return { ops, lines: lines.length };
  };

  // Two columns: the left text wraps before it reaches the right one.
  const split = (left: string, face: Face, right: string, y: number): { ops: Op[]; lines: number } => {
    const rightRuns = right ? wrap([{ text: right, face: 'regular' }], size, width * 0.45, measure) : [];
    const rightWidth = Math.max(0, ...rightRuns.map((l) => measure(l[0].text, 'regular', size)));
    const leftRuns = left ? wrap([{ text: left, face }], size, width - rightWidth - (rightWidth ? 14 : 0), measure) : [];
    const ops: Op[] = [];
    const rows = Math.max(leftRuns.length, rightRuns.length);
    for (let i = 0; i < rows; i++) {
      if (leftRuns[i]) ops.push(text(leftRuns[i][0].text, face, margin, y + line * i));
      if (rightRuns[i]) {
        const t = rightRuns[i][0].text;
        ops.push(text(t, 'regular', margin + width - measure(t, 'regular', size), y + line * i));
      }
    }
    return { ops, lines: rows };
  };

  // Name and contact lines, centred.
  const centred = (w: number) => margin + Math.max(0, (width - w) / 2);
  const nameSize = size * 2.05;
  const name = toPrintable(cv.name);
  const head: Op[] = [];
  let y = 0;
  if (name) {
    for (const l of wrap([{ text: name, face: 'bold' }], nameSize, width, measure)) {
      y += nameSize * (y ? 1.1 : 0.8);
      head.push(text(l[0].text, 'bold', centred(measure(l[0].text, 'bold', nameSize)), y, nameSize));
    }
    y += size * 0.55;
  }
  const email = toPrintable(cv.email);
  // A link copied from the LinkedIn app carries tracking after the “?”, which would run off the page.
  const linkedin = toPrintable(cv.linkedin).replace(/^https?:\/\/(www\.)?/i, '').replace(/[?#].*$/, '').replace(/\/$/, '');
  const contact = [
    { t: toPrintable(cv.city) },
    { t: toPrintable(cv.phone) },
    { t: email, href: /^\S+@\S+$/.test(email) ? `mailto:${email}` : undefined },
    { t: linkedin, href: linkedin ? linkFor(linkedin) : undefined },
  ].filter((c) => c.t).flatMap((c) => (measure(c.t, 'regular', size) <= width ? [c] : wrap([{ text: c.t, face: 'regular' }], size, width, measure).map((l) => ({ ...c, t: l[0].text }))));
  if (contact.length) {
    const gap = '  |  ';
    const gapWidth = measure(gap, 'regular', size);
    // Break into rows first, because a row can only be centred once its width is known.
    const rows: { width: number; items: (typeof contact[number] & { width: number })[] }[] = [];
    for (const c of contact) {
      const item = { ...c, width: measure(c.t, 'regular', size) };
      const row = rows.at(-1);
      if (row && row.width + gapWidth + item.width <= width) {
        row.items.push(item);
        row.width += gapWidth + item.width;
      } else rows.push({ width: item.width, items: [item] });
    }
    rows.forEach((row, i) => {
      y += i ? line : size;
      let x = centred(row.width);
      row.items.forEach((c, n) => {
        if (n) {
          head.push(text(gap, 'regular', x, y));
          x += gapWidth;
        }
        head.push(text(c.t, 'regular', x, y, size, c.href));
        x += c.width;
      });
    });
  }
  if (head.length) blocks.push({ before: 0, height: y + size * 0.25, ops: head });

  const heading = (title: string): Block => {
    const s = size * 1.12;
    return {
      before: size * 1.25 * air,
      height: s * 1.35 + size * 0.45,
      ops: [text(title, 'bold', margin, s * 0.85, s), { kind: 'rule', x: margin, y: s * 1.22, width }],
    };
  };
  const join = (a: Block, b: Block): Block => ({
    before: a.before,
    height: a.height + b.before + b.height,
    ops: [...a.ops, ...b.ops.map((o) => ({ ...o, y: o.y + a.height + b.before }))],
  });

  const entry = (e: Entry, previous: Entry | undefined): Block[] => {
    const org = toPrintable(e.org);
    const place = toPrintable(e.place);
    const about = toPrintable(e.about);
    const dates = [toPrintable(e.start), toPrintable(e.end)].filter(Boolean).join(' – ');
    const title = toPrintable(e.title);
    // Two roles in a row at the same place share one heading.
    const same = !!org && !!previous && toPrintable(previous.org) === org && (!place || toPrintable(previous.place) === place);
    const ops: Op[] = [];
    let rows = 0;
    const add = (r: { ops: Op[]; lines: number }) => { ops.push(...r.ops); rows += r.lines; };
    const base = () => size * 0.8 + line * rows;
    if (!same && (org || place)) add(split(org, 'bold', place, base()));
    if (about && !(same && toPrintable(previous!.about) === about)) add(paragraph([{ text: about, face: 'regular' }], 0, base()));
    if (title || dates) add(split(title, 'italic', dates, base()));
    const out: Block[] = [];
    let current: Block = { before: size * (same ? 0.3 : 0.6) * air, height: line * rows, ops };
    for (const raw of e.bullets) {
      const t = toPrintable(stripBullet(raw));
      if (!t) continue;
      const p = paragraph([{ text: t, face: 'regular' }], size * 1.05, size * 0.8);
      const b: Block = { before: size * 0.12 * air, height: line * p.lines, ops: [text('•', 'regular', margin + size * 0.2, size * 0.8), ...p.ops] };
      // Keep the first bullet with its entry heading.
      if (current.ops === ops) current = join(current, b);
      else { out.push(current); current = b; }
    }
    if (current.ops.length) out.push(current);
    return out;
  };

  const section = (title: string, body: Block[]) => {
    if (!body.length) return;
    const [first, ...rest] = body;
    blocks.push(join(heading(title), { ...first, before: 0 }), ...rest);
  };

  for (const key of sections) {
    let previous: Entry | undefined;
    section(sectionTitles[key], cv[key].flatMap((e) => {
      const made = entry(e, previous);
      if (made.length) previous = e;
      return made;
    }));
  }
  section(sectionTitles.extra, extraFields.flatMap((f): Block[] => {
    const value = toPrintable(cv.extra[f.key]);
    if (!value) return [];
    const p = paragraph([{ text: `${f.label}: `, face: 'bold' }, { text: value, face: 'regular' }], 0, size * 0.8);
    return [{ before: size * 0.15 * air, height: line * p.lines, ops: p.ops }];
  }));
  return blocks;
}

function paginate(blocks: Block[], { top }: Fit): Op[][] {
  const bottom = page.height - top;
  const pages: Op[][] = [[]];
  let y = top;
  for (const b of blocks) {
    let at = y + (y > top ? b.before : 0);
    if (at + b.height > bottom && y > top) {
      pages.push([]);
      at = top;
    }
    pages[pages.length - 1].push(...b.ops.map((o) => ({ ...o, y: o.y + at })));
    y = at + b.height;
  }
  return pages;
}

/** Uses the largest type that keeps the CV on one page, and a second page only if it must. */
export function layoutCv(cv: Cv, measure: Measure): Layout {
  const attempt = (size: number, fit: Fit): Layout => ({ pages: paginate(build(cv, size, fit, measure), fit), size });
  for (let size = largest; size >= smallest; size -= 0.25) {
    for (const fit of fits) {
      const result = attempt(size, fit);
      if (result.pages.length === 1) return result;
    }
  }
  const last = attempt(smallest, tightest);
  return last.pages.length === 1 ? last : attempt(smallest, fits[2]);
}
