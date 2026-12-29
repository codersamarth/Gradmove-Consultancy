// Works out the task list and the calendar file. No page code here, so it can be tested on its own.
export interface Round { name: string; date: string }
export interface School { id: string; school: string; programme: string; rounds: Round[]; rolling: boolean; zone: string; terms?: string; closes?: string; note?: string; source?: string; checked?: string; url: string }
/** `round` is a round's name, or 'own' when the visitor sets the date. */
export interface Choice { id: string; round: string; own?: string }
export interface Item { key: string; date: string; due: string; kind: 'task' | 'deadline'; title: string; detail: string; id?: string; label?: string }

const dayMs = 86_400_000;
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) && addDays(s, 0) === s;
/** Dates stay as year-month-day text, so time zones can't move them. */
export function addDays(iso: string, days: number): string {
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(t) ? '' : new Date(t + days * dayMs).toISOString().slice(0, 10);
}
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / dayMs);
/** Today's date, in one school's time zone or, with none given, the visitor's. A deadline day ends when it ends at the school. */
export const dateIn = (zone?: string, now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
export type Today = (s?: School) => string;
export const clock: Today = (s) => dateIn(s?.zone);
/** Each school's name, with its programme where the visitor has picked two at the same school. */
export function labels(choices: Choice[], schools: Map<string, School>): Map<string, string> {
  const picked = choices.flatMap((c) => schools.get(c.id) ?? []);
  return new Map(picked.map((s) => [s.id, picked.some((o) => o !== s && o.school === s.school) ? `${s.school}, ${s.programme}` : s.school]));
}

export const openRounds = (s: School, today: Today) => s.rounds.filter((r) => r.date >= today(s)).sort((a, b) => a.date.localeCompare(b.date));

/** The next round still open, or a date of the visitor's own where the school has none. */
export function firstChoice(s: School, today: Today): Choice {
  const open = openRounds(s, today);
  // Scholarship dates come first at some schools, but they don't apply to everyone.
  return { id: s.id, round: (open.find((r) => !/scholarship/i.test(r.name)) ?? open[0])?.name ?? 'own' };
}

export function dateOf(c: Choice, s: School): string | undefined {
  if (c.round === 'own') return isDate(c.own) ? c.own : undefined;
  return s.rounds.find((r) => r.name === c.round)?.date;
}

/** Done once for every school, counted back from the first deadline. */
const shared = [
  { key: 'test', days: 56, title: 'Book any GMAT, GRE or English test you need', detail: 'Check which tests each school accepts.' },
  { key: 'referees', days: 42, title: 'Ask your referees', detail: 'Tell them your deadline and remind them what you did together.' },
  { key: 'cv', days: 21, title: 'Finish your CV', detail: 'Keep it to one page.' },
];
/** Done for each school. */
const each = [
  { key: 'draft', days: 28, title: 'Write a first draft of the essays', detail: 'Check the questions on the school’s own form.' },
  { key: 'read', days: 10, title: 'Ask someone to read the final draft', detail: 'Choose someone who’ll tell you what’s unclear.' },
  { key: 'submit', days: 3, title: 'Submit', detail: 'Leave time for upload problems and late references.' },
];

export function makePlan(choices: Choice[], schools: Map<string, School>, today: Today): Item[] {
  const here = today();
  const label = labels(choices, schools);
  const dated = choices.flatMap((c) => {
    const s = schools.get(c.id);
    const date = s && dateOf(c, s);
    return s && date && date >= today(s) ? [{ c, s, date }] : [];
  }).sort((a, b) => a.date.localeCompare(b.date) || a.s.school.localeCompare(b.s.school));
  if (!dated.length) return [];
  // Late tasks move to today, but never past the deadline itself.
  const start = (due: string, last: string) => [due < here ? here : due, last].sort()[0];
  const soon = daysBetween(here, dated[0].date) < 21;
  const name = (s: School) => `${s.school}, ${s.programme}`;
  const items: Item[] = shared.map((t) => {
    const due = addDays(dated[0].date, -t.days);
    const words = soon && t.key === 'test'
      ? { title: 'Check you have every test score you need', detail: 'A test you book now may not give you a score in time. If you still need one, a later round may suit you better.' }
      : { title: t.title, detail: t.detail };
    return { key: t.key, due, date: start(due, dated[0].date), kind: 'task', ...words };
  });
  for (const { c, s, date } of dated) {
    for (const t of each) {
      const due = addDays(date, -t.days);
      items.push({ key: `${t.key}:${s.id}`, due, date: start(due, date), kind: 'task', title: t.title, detail: `${name(s)}. ${t.detail}`, id: s.id, label: label.get(s.id) });
    }
    items.push({ key: `deadline:${s.id}`, due: date, date, kind: 'deadline', title: c.round === 'own' ? `My date for ${label.get(s.id)}` : `${label.get(s.id)} deadline`, detail: `${s.programme}${c.round === 'own' ? ', your own date' : `, ${c.round}`}`, id: s.id });
  }
  const rank = (i: Item) => (i.kind === 'deadline' ? 1 : 0);
  return items.sort((a, b) => a.date.localeCompare(b.date) || rank(a) - rank(b) || a.due.localeCompare(b.due));
}

// ---------- Calendar file ----------

const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Calendar files allow 75 bytes on a line. Longer lines continue on the next, after a space. */
function fold(line: string): string {
  const bytes = new TextEncoder();
  let out = '', used = 0;
  for (const ch of line) {
    const size = bytes.encode(ch).length;
    if (used + size > 74) { out += '\r\n '; used = 1; }
    out += ch;
    used += size;
  }
  return out;
}
const compact = (iso: string) => iso.replaceAll('-', '');

export function describe(i: Item, s?: School): string {
  const lines = [i.detail];
  if (i.kind === 'deadline') {
    lines.push('Schools close at a set time in their own time zone, so submit early.');
    if (s?.note) lines.push(s.note);
    if (s?.source) lines.push(`Check the date on the school’s page: ${s.source}`);
  }
  if (s) lines.push(s.url);
  return lines.join('\n');
}

/** All-day events, so a deadline shows on the right day wherever the phone is. */
export function calendarFile(items: Item[], schools: Map<string, School>, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GradMove//Deadline planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Master’s applications'];
  for (const i of items) {
    const s = i.id ? schools.get(i.id) : undefined;
    const title = i.kind === 'task' && s ? `${i.title}: ${i.label ?? s.school}` : i.title;
    // 9am seven days before and the day before, or 9am on the day for tasks.
    const alarms = i.kind === 'deadline' ? ['-P6DT15H', '-PT15H'] : ['PT9H'];
    lines.push('BEGIN:VEVENT', `UID:${i.key.replace(':', '-')}@gradmoveconsultancy.com`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(i.date)}`, `DTEND;VALUE=DATE:${compact(addDays(i.date, 1))}`,
      `SUMMARY:${escape(title)}`, `DESCRIPTION:${escape(describe(i, s))}`, 'TRANSP:TRANSPARENT',
      ...alarms.flatMap((t) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(title)}`, `TRIGGER:${t}`, 'END:VALARM']),
      'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

export function googleLink(i: Item, s?: School): string {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: i.title, dates: `${compact(i.date)}/${compact(addDays(i.date, 1))}`, details: describe(i, s) });
  return `https://calendar.google.com/calendar/render?${q}`;
}

// ---------- Sharing and saving ----------

/** Short enough for a chat message: "insead-mim~Round 3.lse-mim~own~2027-02-01" */
export const encode = (choices: Choice[]) => choices.map((c) => [c.id, c.round, ...(c.round === 'own' && c.own ? [c.own] : [])].join('~')).join('.');
export const decode = (text: string): unknown => text.split('.').map((part) => {
  const [id, round, own] = part.split('~');
  return { id, round, own };
});

/** Drops anything that no longer matches our list, and moves a round that has gone to the next open one. */
export function revive(raw: unknown, schools: Map<string, School>, today: Today): Choice[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  return raw.flatMap((c): Choice[] => {
    const s = c && typeof c === 'object' ? schools.get(String((c as Choice).id)) : undefined;
    if (!s || seen.has(s.id)) return [];
    seen.add(s.id);
    const { round, own } = c as Choice;
    if (round === 'own') return [{ id: s.id, round, own: isDate(own) ? own : undefined }];
    return [s.rounds.some((r) => r.name === round) ? { id: s.id, round } : firstChoice(s, today)];
  });
}
