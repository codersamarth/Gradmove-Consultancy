import { found, words } from '../data/search';
import { calendarFile, clock, dateOf, daysBetween, decode, encode, firstChoice, googleLink, isDate, labels, makePlan, openRounds, revive, type Choice, type School } from './plan';

const storageKey = 'gradmove-deadline-plan';
const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const rows = [...document.querySelectorAll<HTMLElement>('[data-school]')];
const schools = new Map<string, School>(rows.map((r) => {
  const s = JSON.parse(r.dataset.school!) as School;
  return [s.id, s];
}));
/** Links on this site, read from the page so they work wherever it's hosted. */
const pageLink = new Map(rows.map((r) => [r.querySelector('input')!.value, r.querySelector('a')!.href]));
const index = new Map(rows.map((r) => [r.querySelector('input')!.value, words(r.dataset.words!)]));
const today = clock;
const savedText = find('[data-saved]').textContent!;
const long = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const show = (iso: string) => long.format(new Date(`${iso}T00:00:00Z`));

interface Saved { choices: Choice[]; done: string[]; noTasks?: boolean }
const load = (): Saved => {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    return { choices: revive(raw?.choices, schools, today), done: Array.isArray(raw?.done) ? raw.done.filter((d: unknown) => typeof d === 'string') : [], noTasks: raw?.noTasks === true };
  } catch { return { choices: [], done: [] }; }
};
let state = load();
/** The visitor's own plan, kept while they look at one someone sent them. */
let mine: Saved | undefined;

function save() {
  find('[data-saved]').textContent = savedText;
  try {
    if (state.choices.length) localStorage.setItem(storageKey, JSON.stringify(state));
    else localStorage.removeItem(storageKey);
  } catch { find('[data-saved]').textContent = 'This browser won’t save your plan, so add it to your calendar before you leave.'; }
}
function announce(message: string) {
  const live = find('[data-announce]');
  live.textContent = '';
  window.setTimeout(() => { live.textContent = message; }, 50);
}
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
const inDays = (iso: string, from: string) => {
  const n = daysBetween(from, iso);
  return n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
};

// ---------- Choosing schools ----------

const search = find<HTMLInputElement>('[data-search]');
let counting = 0;
function filterRows() {
  let shown = 0;
  clearTimeout(counting);
  // A school whose own name is typed comes before one that only matches on its city.
  const typed = search.value.trim().toLowerCase();
  const named = (r: Element) => typed.length > 1 && r.querySelector('strong')!.textContent!.toLowerCase().startsWith(typed);
  rows[0].parentElement!.append(...rows.filter(named), ...rows.filter((r) => !named(r)));
  for (const r of rows) {
    const ok = found(search.value, index.get(r.querySelector('input')!.value)!);
    r.hidden = !ok;
    if (ok) shown++;
  }
  find('[data-none]').hidden = shown > 0;
  if (search.value.trim()) counting = window.setTimeout(() => announce(shown ? `${shown} ${shown === 1 ? 'programme matches' : 'programmes match'}.` : 'Nothing matches.'), 700);
}
search.addEventListener('input', filterRows);
for (const r of rows) {
  const box = r.querySelector('input')!;
  box.addEventListener('change', () => {
    const s = schools.get(box.value)!;
    if (box.checked) state.choices.push(firstChoice(s, today));
    else remove(s.id);
    changed(`${s.school}, ${s.programme}, ${box.checked ? 'added to' : 'removed from'} your plan.`);
  });
}
function remove(id: string) {
  state.choices = state.choices.filter((c) => c.id !== id);
  state.done = state.done.filter((d) => !d.endsWith(`:${id}`));
}

// ---------- The plan ----------

/** A date the visitor sets is about their day. A school's own round is about the school's. */
const dayFor = (c: Choice, s: School) => (c.round === 'own' ? today() : today(s));

function chosen(c: Choice) {
  const s = schools.get(c.id)!;
  const open = openRounds(s, today);
  const now = dayFor(c, s);
  const date = dateOf(c, s);
  const card = el('li', { className: 'dp-card' });
  card.dataset.id = c.id;
  const top = el('div', { className: 'dp-top' }, el('h3', {}, el('a', { href: pageLink.get(c.id)! }, s.school), el('span', {}, s.programme)));
  const drop = el('button', { type: 'button', className: 'dp-quiet' }, 'Remove');
  drop.setAttribute('aria-label', `Remove ${s.school}, ${s.programme}`);
  drop.addEventListener('click', () => {
    remove(c.id);
    changed(`${s.school} removed from your plan.`);
    (find<HTMLElement>('[data-chosen] button') ?? search).focus();
  });
  top.append(drop);

  const pick = el('select', { id: `round-${c.id}` });
  // A round that has closed stays in the list while it's selected, so the plan never changes silently.
  const listed = date && c.round !== 'own' && date < now ? [{ name: c.round, date }, ...open] : open;
  for (const r of listed) pick.append(el('option', { value: r.name }, `${r.name}, ${show(r.date).replace(/^\w+,? /, '')}${r.date < now ? ' (closed)' : ''}`));
  pick.append(el('option', { value: 'own' }, 'My own date'));
  pick.value = c.round;
  pick.addEventListener('change', () => { c.round = pick.value; changed(`${s.school}: ${pick.selectedOptions[0].textContent}.`, `#round-${c.id}`); });
  const fields = el('div', { className: 'dp-fields' }, el('div', {}, el('label', { htmlFor: pick.id }, 'Aim for'), pick));
  if (c.round === 'own') {
    const own = el('input', { type: 'date', id: `own-${c.id}`, value: c.own ?? '', min: now, max: s.closes ?? '' });
    // Typing a date passes through other dates, some of them in year 0002. So this field is never redrawn
    // while someone is in it, and an unfinished date only counts once they leave.
    const set = (left: boolean) => {
      const value = isDate(own.value) ? own.value : undefined;
      if (value === c.own || (!value && !left)) return;
      c.own = value;
      save();
      draw(true);
    };
    let before = c.own;
    own.addEventListener('focus', () => { before = c.own; });
    own.addEventListener('change', () => set(false));
    own.addEventListener('blur', () => { set(true); if (c.own && c.own !== before) announce(`${s.school}: ${show(c.own)}.`); });
    fields.append(el('div', {}, el('label', { htmlFor: own.id }, 'Submit by'), own));
  }
  card.append(top, fields, statusOf(c, s));
  if (s.note) card.append(el('p', { className: 'dp-note' }, s.note));
  if (s.source) card.append(el('p', { className: 'dp-note' }, el('a', { href: s.source, target: '_blank', rel: 'noopener' }, 'Check on the school’s page', el('span', { className: 'sr' }, `: ${s.school} (opens in a new tab)`))));
  return card;
}

function statusOf(c: Choice, s: School) {
  const open = openRounds(s, today), date = dateOf(c, s), now = dayFor(c, s);
  const status = el('p', { className: 'dp-status' });
  if (!date) {
    status.textContent = c.round === 'own' && open.length ? 'Set the date you want to submit by.' : s.rolling ? `${s.terms}. Set a date of your own. Earlier is usually safer.`
      : s.rounds.length ? 'Every round we know of has closed. Check the school’s page for the next intake, or set your own date.'
      : 'We couldn’t confirm a deadline. Check the school’s page, then set the date here.';
  } else if (s.closes && date > s.closes) {
    status.textContent = `This is after the school’s last date, ${show(s.closes)}. Choose an earlier one.`;
    status.classList.add('warn');
  } else if (date < now) {
    status.textContent = open.length && c.round !== 'own' ? 'This round has closed. Choose a later one.' : 'This date has passed. Choose a later one.';
    status.classList.add('warn');
  } else {
    const n = daysBetween(now, date);
    status.textContent = `Due ${inDays(date, now)}.`;
    if (n === 0 && c.round !== 'own') status.textContent = 'Due today, by the school’s own clock. Some schools close before midnight.';
    if (c.round === 'own' && s.rolling) status.textContent += ` ${s.terms}.`;
    const later = open.find((r) => r.date > date);
    if (n < 14) status.textContent += later && c.round !== 'own' ? ` That’s tight. The next date listed is ${later.name}, ${show(later.date)}.` : ' That’s tight, so start today.';
    if (n < 14) status.classList.add('warn');
  }
  return status;
}

/** The days it last drew for, so a page left open can tell when a day has ended. */
let drawnFor = '';
const days = () => [today(), ...state.choices.map((c) => today(schools.get(c.id)))].join();

/** `keepCards` leaves the date fields alone while someone is typing in one. */
function draw(keepCards = false) {
  const { choices } = state;
  drawnFor = days();
  find<HTMLInputElement>('[data-tasks]').checked = !state.noTasks;
  for (const r of rows) {
    const box = r.querySelector('input')!;
    box.checked = choices.some((c) => c.id === box.value);
  }
  const byDate = [...choices].sort((a, b) => (dateOf(a, schools.get(a.id)!) ?? '9999').localeCompare(dateOf(b, schools.get(b.id)!) ?? '9999'));
  if (keepCards) {
    for (const card of document.querySelectorAll<HTMLElement>('.dp-card')) {
      const c = choices.find((x) => x.id === card.dataset.id);
      if (c) card.querySelector('.dp-status')!.replaceWith(statusOf(c, schools.get(c.id)!));
    }
  } else find('[data-chosen]').replaceChildren(...byDate.map(chosen));
  find('[data-empty]').hidden = choices.length > 0;
  find('[data-plan]').hidden = choices.length === 0;
  const jump = find('[data-jump]');
  jump.querySelector('a')!.textContent = choices.length === 1 ? 'See my plan, 1 programme' : `See my plan, ${choices.length} programmes`;
  jump.classList.toggle('ready', choices.length > 0);

  const items = makePlan(choices, schools, today);
  find('[data-dated]').hidden = !items.length;
  find('[data-undated]').hidden = items.length > 0;
  const late = items.filter((i) => i.kind === 'task' && i.due <= today());
  const rest = items.filter((i) => !late.includes(i));
  const groups: [string, typeof items][] = late.length ? [['Start now', late]] : [];
  const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  for (const i of rest) {
    const name = month.format(new Date(`${i.date}T00:00:00Z`));
    if (groups.at(-1)?.[0] !== name) groups.push([name, []]);
    groups.at(-1)![1].push(i);
  }
  find('[data-list]').replaceChildren(...groups.map(([name, list]) => el('section', {}, el('h3', {}, name), el('ul', {}, ...list.map((i) => {
    const when = i.kind === 'task' && i.due <= today() ? '' : show(i.date);
    if (i.kind === 'deadline') {
      return el('li', { className: 'dp-deadline' }, el('p', {}, el('strong', {}, i.title), el('span', {}, i.detail)),
        el('p', {}, `${when}, ${inDays(i.date, dayFor(choices.find((c) => c.id === i.id)!, schools.get(i.id!)!))}`),
        el('a', { href: googleLink(i, schools.get(i.id!)), target: '_blank', rel: 'noopener' }, 'Add to Google Calendar', el('span', { className: 'sr' }, `: ${i.title} (opens in a new tab)`)));
    }
    const box = el('input', { type: 'checkbox', checked: state.done.includes(i.key) });
    box.addEventListener('change', () => {
      state.done = box.checked ? [...state.done, i.key] : state.done.filter((d) => d !== i.key);
      save();
    });
    return el('li', {}, el('label', {}, box, el('span', {}, el('strong', {}, i.title), el('span', {}, i.detail))), el('p', {}, when));
  })))));
}

function changed(message?: string, focus?: string) {
  dropUndo();
  save();
  draw();
  if (focus) find<HTMLElement>(focus)?.focus();
  if (message) announce(message);
}

// ---------- Calendar and sharing ----------

const say = (message: string) => { find('[data-result]').textContent = message; };
find('[data-tasks]').addEventListener('change', (e) => {
  state.noTasks = !(e.target as HTMLInputElement).checked;
  save();
});
let lastFile = -Infinity;
find('[data-download]').addEventListener('click', () => {
  // A double press would save the file twice.
  if (performance.now() - lastFile < 1000) return;
  lastFile = performance.now();
  const tasks = find<HTMLInputElement>('[data-tasks]').checked;
  const items = makePlan(state.choices, schools, today).filter((i) => i.kind === 'deadline' || (tasks && !state.done.includes(i.key)));
  const url = URL.createObjectURL(new Blob([calendarFile(items, schools)], { type: 'text/calendar;charset=utf-8' }));
  const link = el('a', { href: url, download: 'masters-deadlines.ics' });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  const name = labels(state.choices, schools);
  const missing = state.choices.filter((c) => !items.some((i) => i.key === `deadline:${c.id}`)).map((c) => name.get(c.id));
  say(`${missing.length ? `Not in the file, because there’s no date ahead: ${missing.join('; ')}. ` : ''}Your calendar file is ready. Open it to add the dates. If your phone doesn’t offer that, use “Add to Google Calendar” beside each deadline.`);
});
find('[data-share]').addEventListener('click', async () => {
  const url = `${location.origin}${location.pathname}?${new URLSearchParams({ plan: encode(state.choices) })}`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: 'My Master’s deadlines', url }); return; }
    await navigator.clipboard.writeText(url);
    say('Link copied. Anyone who opens it sees your schools and dates, but not your ticks.');
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
    find('[data-result]').replaceChildren('Copy this link: ', el('a', { href: url }, url));
  }
});
find('[data-print]').addEventListener('click', () => window.print());
/** Undo only makes sense straight after clearing. It also mustn't wait for the next person on a shared computer. */
let undoTimer = 0;
function dropUndo() {
  if (!undoTimer) return;
  clearTimeout(undoTimer);
  undoTimer = 0;
  find('[data-notice]').hidden = true;
}
const clear = find<HTMLButtonElement>('[data-clear]');
clear.addEventListener('click', () => {
  const old = state;
  state = { choices: [], done: [] };
  changed('Your plan is cleared.');
  const undo = el('button', { type: 'button', className: 'dp-quiet' }, 'Undo');
  undo.addEventListener('click', () => { state = old; changed('Your plan is back.'); find<HTMLElement>('[data-chosen] a')?.focus(); });
  notice('Your plan is cleared.', undo);
  undoTimer = window.setTimeout(dropUndo, 60_000);
  undo.focus();
});
function notice(text: string, ...actions: Node[]) {
  const n = find('[data-notice]');
  n.replaceChildren(el('span', {}, text), ...actions);
  n.hidden = false;
}

// ---------- Opening ----------

const asked = new URLSearchParams(location.search);
const add = asked.get('add');
if (asked.has('plan')) {
  const choices = revive(decode(asked.get('plan')!), schools, today);
  if (choices.length) {
    if (encode(state.choices) === encode(choices)) {
      // It's the plan already saved here, so keep its ticks.
    } else if (!state.choices.length) {
      state = { choices, done: [] };
      save();
      notice('This plan came from a link. It’s now saved in this browser.');
    } else {
      mine = state;
      const back = el('button', { type: 'button', className: 'dp-quiet' }, 'Go back to my own plan');
      back.addEventListener('click', () => { state = mine!; find('[data-notice]').hidden = true; changed('This is your own plan again.'); });
      const keep = el('button', { type: 'button', className: 'dp-quiet' }, 'Save this one instead');
      keep.addEventListener('click', () => { save(); keep.remove(); announce('This plan is saved, in place of your own.'); });
      notice('You’ve opened a plan someone shared. If you change it, it replaces your own.', back, keep);
      state = { choices, done: [] };
      find('[data-saved]').textContent = 'This shared plan isn’t saved here. Your own plan still is.';
    }
  }
} else if (add && schools.has(add) && !state.choices.some((c) => c.id === add)) {
  state.choices.push(firstChoice(schools.get(add)!, today));
  save();
}
// A reload shouldn't bring back a school the visitor has since removed.
if (location.search) try { history.replaceState(null, '', location.pathname); } catch { /* sandboxed preview */ }
filterRows();
draw();
if (add || asked.has('plan')) find('#plan').scrollIntoView();
window.addEventListener('storage', (e) => { if (e.key === storageKey) { state = load(); draw(); } });
// A page left open overnight would otherwise still say “Due today”.
const refresh = () => { if (!document.hidden && days() !== drawnFor) draw(document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'date'); };
window.setInterval(refresh, 30_000);
document.addEventListener('visibilitychange', refresh);
window.addEventListener('pageshow', (e) => { if (e.persisted) { state = load(); draw(); } });
// On phones, the shortcut to the plan steps aside once the plan is on screen.
new IntersectionObserver(([e]) => { find('[data-jump]').hidden = e.isIntersecting; }, { rootMargin: '0px 0px -35% 0px' }).observe(find('#plan'));
