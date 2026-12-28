import regularUrl from './fonts/cv-regular.ttf?url';
import boldUrl from './fonts/cv-bold.ttf?url';
import italicUrl from './fonts/cv-italic.ttf?url';
import { sectionCopy } from '../data/cv-maker';
import { layoutCv, page as sheet, type Face, type Layout, type Measure } from './layout';
import {
  blankCv, blankEntry, cvHasContent, entryHasContent, exampleCv, extraFields, reviveCv, sections,
  type Cv, type Entry, type SectionKey,
} from './model';
import { bulletHint, clean, stripBullet, unprintable } from './text';

const storageKey = 'gradmove-cv-draft';
const svgNs = 'http://www.w3.org/2000/svg';
const maxBullets = 6;
const fontUrls: Record<Face, string> = { regular: regularUrl, bold: boldUrl, italic: italicUrl };
const cssFont: Record<Face, string> = { regular: '400', bold: '700', italic: 'italic 400' };

const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

let cv = load();
let fontData: Promise<Record<Face, ArrayBuffer>> | undefined;
let measure: Measure;
let current: Layout;
let ids = 0;

// ---------- Saving on this device ----------

function load(): Cv {
  try {
    return reviveCv(JSON.parse(localStorage.getItem(storageKey) ?? 'null'));
  } catch {
    return blankCv();
  }
}

function save() {
  try {
    if (cvHasContent(cv)) localStorage.setItem(storageKey, JSON.stringify(cv));
    else localStorage.removeItem(storageKey);
  } catch {
    find('[data-saved]').textContent = 'This browser won’t save your draft, so download your CV before you leave.';
  }
}

// ---------- Fonts ----------

function loadFonts() {
  fontData ??= (async () => {
    const faces = Object.keys(fontUrls) as Face[];
    const files = await Promise.all(faces.map(async (f) => {
      const res = await fetch(fontUrls[f]);
      if (!res.ok) throw new Error(`Font ${f} failed to load`);
      return [f, await res.arrayBuffer()] as const;
    }));
    return Object.fromEntries(files) as Record<Face, ArrayBuffer>;
  })();
  // Let a later attempt retry after a dropped connection.
  fontData.catch(() => { fontData = undefined; });
  return fontData;
}

async function prepareMeasure() {
  const data = await loadFonts();
  await Promise.all((Object.keys(data) as Face[]).map(async (f) => {
    const face = new FontFace('GradMove CV', data[f], { weight: f === 'bold' ? '700' : '400', style: f === 'italic' ? 'italic' : 'normal' });
    document.fonts.add(await face.load());
  }));
  const ctx = document.createElement('canvas').getContext('2d')!;
  const cache = new Map<string, number>();
  measure = (text, face, size) => {
    const key = face + text;
    let w = cache.get(key);
    if (w === undefined) {
      if (cache.size > 20000) cache.clear();
      ctx.font = `${cssFont[face]} 100px "GradMove CV"`;
      w = ctx.measureText(text).width / 100;
      cache.set(key, w);
    }
    return w * size;
  };
}

// ---------- Preview ----------

function drawPreview() {
  if (!measure) return;
  const own = cvHasContent(cv);
  current = layoutCv(own ? cv : exampleCv, measure);
  const holder = find('[data-pages]');
  holder.replaceChildren(...current.pages.map((ops, i) => {
    const svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('viewBox', `0 0 ${sheet.width} ${sheet.height}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${own ? 'Your CV' : 'Example CV'}, page ${i + 1} of ${current.pages.length}`);
    for (const op of ops) {
      if (op.kind === 'rule') {
        const r = document.createElementNS(svgNs, 'line');
        for (const [k, v] of Object.entries({ x1: op.x, x2: op.x + op.width, y1: op.y, y2: op.y })) r.setAttribute(k, String(v));
        svg.append(r);
        continue;
      }
      const t = document.createElementNS(svgNs, 'text');
      t.setAttribute('x', String(op.x));
      t.setAttribute('y', String(op.y));
      t.setAttribute('font-size', String(op.size));
      if (op.face === 'bold') t.setAttribute('font-weight', '700');
      if (op.face === 'italic') t.setAttribute('font-style', 'italic');
      t.textContent = op.text;
      svg.append(t);
    }
    return svg;
  }));

  find('[data-example]').hidden = own;
  const fit = find('[data-fit]');
  const over = own && current.pages.length > 1;
  fit.classList.toggle('over', over);
  const message = !own ? 'Start typing and this becomes yours.'
    : over ? `Runs to ${current.pages.length} pages. Aim for one: cut your weakest bullets first.`
    : 'Fits on one page.';
  if (fit.textContent !== message) fit.textContent = message;

  const bad = own ? unprintable(allText(cv)) : [];
  const warn = find('[data-unprintable]');
  warn.hidden = !bad.length;
  if (bad.length) warn.textContent = `Our CV font can’t print these characters, so they’ll be left out: ${bad.slice(0, 12).join(' ')}`;
}

const allText = (c: Cv) =>
  [c.name, c.email, c.phone, c.city, c.linkedin, ...Object.values(c.extra),
    ...sections.flatMap((k) => c[k].flatMap((e) => [e.org, e.about, e.place, e.title, e.start, e.end, ...e.bullets]))].join(' ');

let timer = 0;
function changed() {
  clearTimeout(timer);
  timer = window.setTimeout(() => { save(); drawPreview(); }, 150);
}

// ---------- Form ----------

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function field(label: string, value: string, placeholder: string, set: (v: string) => void, wide = false) {
  const id = `cv-field-${++ids}`;
  const input = el('input', { id, type: 'text', value, placeholder, autocomplete: 'off', maxLength: 200 });
  input.addEventListener('input', () => { set(input.value); changed(); });
  return el('div', { className: wide ? 'cv-field wide' : 'cv-field' }, el('label', { htmlFor: id }, label), input);
}

function button(text: string, className: string, onClick: () => void, name?: string) {
  const b = el('button', { type: 'button', className }, text);
  if (name) b.setAttribute('aria-label', name);
  b.addEventListener('click', onClick);
  return b;
}

const grow = (t: HTMLTextAreaElement) => {
  t.style.height = 'auto';
  t.style.height = `${t.scrollHeight + 2}px`;
};

function bulletList(entry: Entry, key: SectionKey) {
  const copy = sectionCopy[key];
  const box = el('div', { className: 'cv-bullets wide' });
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', copy.labels.bullets);

  const render = (focus?: number) => {
    const rows = entry.bullets.map((value, i) => {
      const id = `cv-field-${++ids}`;
      const area = el('textarea', { id, value, rows: 2, maxLength: 600, placeholder: i === 0 ? copy.strong : '' });
      area.setAttribute('aria-label', `Bullet ${i + 1}`);
      const hint = el('p', { className: 'cv-hint', id: `${id}-hint` });
      area.setAttribute('aria-describedby', hint.id);
      const showHint = () => { hint.textContent = bulletHint(area.value) ?? ''; };
      showHint();
      area.addEventListener('input', () => { entry.bullets[i] = area.value; hint.textContent = ''; grow(area); changed(); });
      area.addEventListener('blur', showHint);
      area.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        if (entry.bullets.length < maxBullets && area.value.trim()) {
          entry.bullets.splice(i + 1, 0, '');
          render(i + 1);
        }
      });
      // Pasting a list fills one bullet per line.
      area.addEventListener('paste', (e) => {
        const lines = (e.clipboardData?.getData('text') ?? '').split(/\r?\n/).map((l) => clean(stripBullet(l))).filter(Boolean);
        if (lines.length < 2 || area.value.trim() || entry.bullets.length - 1 + lines.length > maxBullets) return;
        e.preventDefault();
        entry.bullets.splice(i, 1, ...lines);
        render(i + lines.length - 1);
        changed();
      });
      const row = el('div', { className: 'cv-bullet' }, area);
      if (entry.bullets.length > 1) {
        row.append(button('Remove', 'cv-quiet', () => {
          entry.bullets.splice(i, 1);
          render(Math.max(0, i - 1));
          changed();
        }, `Remove bullet ${i + 1}`));
      }
      row.append(hint);
      return row;
    });
    box.replaceChildren(el('p', { className: 'cv-label' }, copy.labels.bullets), ...rows);
    if (entry.bullets.length < maxBullets) {
      box.append(button('Add a bullet', 'cv-quiet', () => { entry.bullets.push(''); render(entry.bullets.length - 1); }));
    }
    const areas = box.querySelectorAll('textarea');
    if (box.isConnected) areas.forEach(grow);
    if (focus !== undefined) areas[focus]?.focus();
  };
  render();
  return box;
}

function renderSection(key: SectionKey, focus?: number) {
  const copy = sectionCopy[key];
  const list = cv[key];
  const holder = find(`[data-entries="${key}"]`);
  holder.replaceChildren(...list.map((e, i) => {
    const { labels, placeholders } = copy;
    const legend = el('legend', {}, e.org.trim() || `${labels.org} ${i + 1}`);
    const tools = el('div', { className: 'cv-tools' });
    if (i > 0) {
      tools.append(button('Move up', 'cv-quiet', () => {
        list.splice(i - 1, 2, list[i], list[i - 1]);
        renderSection(key, i - 1);
        changed();
      }, `Move ${legend.textContent} up`));
    }
    if (list.length > 1 || entryHasContent(e)) {
      tools.append(button('Remove', 'cv-quiet', () => {
        list.splice(i, 1);
        if (!list.length) list.push(blankEntry());
        renderSection(key, Math.max(0, i - 1));
        changed();
      }, `Remove ${legend.textContent}`));
    }
    const grid = el('div', { className: 'cv-grid' },
      field(labels.org, e.org, placeholders.org, (v) => { e.org = v; }),
      field('City and country', e.place, 'Leeds, United Kingdom', (v) => { e.place = v; }));
    if (labels.about) grid.append(field(labels.about, e.about, placeholders.about ?? '', (v) => { e.about = v; }, true));
    grid.append(
      field(labels.title, e.title, placeholders.title, (v) => { e.title = v; }, true),
      field('Start', e.start, placeholders.start, (v) => { e.start = v; }),
      field('End', e.end, placeholders.end, (v) => { e.end = v; }),
      bulletList(e, key));
    return el('fieldset', { className: 'cv-entry' }, legend, tools, grid);
  }));
  holder.append(button(copy.add, 'cv-add', () => { list.push(blankEntry()); renderSection(key, list.length - 1); }));
  holder.querySelectorAll('textarea').forEach(grow);
  if (focus !== undefined) holder.querySelectorAll('fieldset')[focus]?.querySelector('input')?.focus();
}

function renderForm() {
  document.querySelectorAll<HTMLInputElement>('[data-contact]').forEach((i) => {
    i.value = cv[i.dataset.contact as 'name'];
  });
  document.querySelectorAll<HTMLTextAreaElement>('[data-extra]').forEach((i) => {
    i.value = cv.extra[i.dataset.extra as (typeof extraFields)[number]['key']];
    grow(i);
  });
  sections.forEach((k) => renderSection(k));
}

function bindStaticFields() {
  document.querySelectorAll<HTMLInputElement>('[data-contact]').forEach((i) =>
    i.addEventListener('input', () => {
      cv[i.dataset.contact as 'name'] = i.value;
      if (i.dataset.contact === 'name' && i.value.trim()) showError('');
      changed();
    }));
  document.querySelectorAll<HTMLTextAreaElement>('[data-extra]').forEach((i) =>
    i.addEventListener('input', () => {
      cv.extra[i.dataset.extra as (typeof extraFields)[number]['key']] = i.value;
      grow(i);
      changed();
    }));
}

// ---------- Download ----------

function showError(message: string) {
  document.querySelectorAll('[data-error]').forEach((e) => { e.textContent = message; });
}

async function download() {
  const name = clean(cv.name);
  if (!name) {
    showError('Add your name first.');
    find<HTMLInputElement>('[data-contact="name"]').focus();
    return;
  }
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-download]');
  buttons.forEach((b) => { b.disabled = true; b.textContent = 'Making your PDF…'; });
  showError('');
  try {
    if (!measure) await prepareMeasure();
    const [{ makePdf }, fonts] = await Promise.all([import('./pdf'), loadFonts()]);
    clearTimeout(timer);
    save();
    drawPreview();
    const bytes = await makePdf(current, name, fonts);
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
    const link = el('a', { href: url, download: `${name.replace(/[\\/:*?"<>|]/g, '')} CV.pdf` });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    const next = find('[data-next]');
    next.hidden = false;
    next.scrollIntoView({ block: 'center' });
    find('[data-next] h2').focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    showError('The PDF couldn’t be made. Check your connection and try again; your details are still here.');
  } finally {
    buttons.forEach((b) => { b.disabled = false; b.textContent = 'Download PDF'; });
  }
}

function bindClear() {
  const clear = find<HTMLButtonElement>('[data-clear]');
  let armed = 0;
  const disarm = () => { clearTimeout(armed); armed = 0; clear.textContent = 'Clear everything'; };
  clear.addEventListener('click', () => {
    if (!armed) {
      clear.textContent = 'Click again to delete your CV';
      armed = window.setTimeout(disarm, 5000);
      return;
    }
    disarm();
    cv = blankCv();
    clearTimeout(timer);
    save();
    renderForm();
    drawPreview();
    find('[data-next]').hidden = true;
  });
}

bindStaticFields();
bindClear();
renderForm();
document.querySelectorAll('[data-download]').forEach((b) => b.addEventListener('click', download));
window.addEventListener('pagehide', save);
// On phones, the shortcut to the preview steps aside once the preview is on screen.
new IntersectionObserver(([e]) => { find('[data-shortcut]').hidden = e.isIntersecting; }, { rootMargin: '0px 0px -25% 0px' }).observe(find('.cv-preview'));
prepareMeasure().then(drawPreview).catch(() => {
  find('[data-fit]').textContent = 'The preview couldn’t load. Check your connection and refresh; your details are saved.';
});
