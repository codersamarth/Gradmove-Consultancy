import { useEffect, useMemo, useState } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import './finder.css';
import { found, words } from '../data/search';

export interface Row {
  id: string; school: string; programme: string; type: string; city: string; country: string; place: string; keywords: string;
  months: number | null; tuition: string | null; amount: number | null; deadline: string | null; rounds: { name: string; date: string }[];
}
const ALL = 'all';
const day = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));

/** After Sliding Number (Animate UI): each digit rolls to its new value. Hidden from screen readers, which hear the plain text beside it. */
const Roll = ({ n }: { n: number }) => (
  <span className="roll">{[...String(n)].map((d, i, all) => <span key={all.length - i}><span style={{ transform: `translateY(${-10 * Number(d)}%)` }}>{'0123456789'.split('').map((x) => <span key={x}>{x}</span>)}</span></span>)}</span>
);

export default function Finder({ rows, builtOn }: { rows: Row[]; builtOn: string }) {
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState(ALL);
  const [type, setType] = useState(ALL);
  const [sort, setSort] = useState('school');
  // Starts from the build date so server and browser agree, then uses today.
  const [today, setToday] = useState(builtOn);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    setQuery(p.get('q') ?? document.getElementById('finder')?.dataset.typed ?? '');
    const known = (key: 'country' | 'type') => rows.find((r) => r[key].toLowerCase() === p.get(key)?.toLowerCase())?.[key] ?? ALL;
    setCountry(known('country'));
    setType(known('type'));
    setSort(['deadline', 'length'].find((s) => s === p.get('sort')) ?? 'school');
    setToday(new Date().toLocaleDateString('en-CA'));
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams();
    if (query) p.set('q', query);
    if (country !== ALL) p.set('country', country);
    if (type !== ALL) p.set('type', type);
    if (sort !== 'school') p.set('sort', sort);
    // Programme pages read this, so "All programmes" returns to the same list.
    try { sessionStorage.setItem('programme-list', p.size ? `?${p}` : ''); } catch { /* storage blocked */ }
    try { history.replaceState(null, '', p.size ? `?${p}` : location.pathname); } catch { /* sandboxed preview */ }
  }, [ready, query, country, type, sort]);

  const options = (key: 'country' | 'type', all: string) => [
    { value: ALL, label: all },
    ...[...new Set(rows.map((r) => r[key]))].sort().map((v) => ({ value: v, label: v })),
  ];
  const next = (r: Row) => r.rounds.filter((d) => d.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];

  // Dated deadlines first, then rolling, closed and not confirmed.
  const order = (r: Row) => next(r)?.date ?? (r.rounds.length ? '9998' : r.deadline ? '9997' : '9999');

  const index = useMemo(() => new Map(rows.map((r) => [r.id, words(r.keywords)])), [rows]);
  const shown = useMemo(() => {
    return rows
      .filter((r) => (country === ALL || r.country === country) && (type === ALL || r.type === type) &&
        found(query, index.get(r.id)!))
      .sort((a, b) => sort === 'deadline'
        ? order(a).localeCompare(order(b)) || a.school.localeCompare(b.school)
        : sort === 'length' ? (a.months ?? 999) - (b.months ?? 999) || a.school.localeCompare(b.school)
        : a.school.localeCompare(b.school) || a.programme.localeCompare(b.programme));
  }, [rows, query, country, type, sort, today]);
  const clear = () => { setQuery(''); setCountry(ALL); setType(ALL); };

  return (
    <Theme theme={neutralTheme} mode="light">
      <div className="finder">
        <div className="controls">
          <TextInput label="Search" type="search" size="lg" value={query} onChange={setQuery} placeholder="School or city…" />
          <Selector label="Country" size="lg" options={options('country', 'All countries')} value={country} onChange={(v: string) => setCountry(v)} />
          <Selector label="Degree" size="lg" options={options('type', 'All degrees')} value={type} onChange={(v: string) => setType(v)} />
          <Selector label="Sort by" size="lg" value={sort} onChange={(v: string) => setSort(v)}
            options={[{ value: 'school', label: 'School name' }, { value: 'deadline', label: 'Next deadline' }, { value: 'length', label: 'Shortest first' }]} />
          <p className="tally" aria-live="polite"><span className="sr">{shown.length === 1 ? '1 programme' : `${shown.length} programmes`}</span><span aria-hidden="true"><Roll n={shown.length} /> {shown.length === 1 ? 'programme' : 'programmes'}</span></p>
        </div>
        <p className="basis">Tuition is shown the way each school quotes it. Some give the whole programme, others a year or a semester.</p>
        {shown.length ? (
          <table className="results">
            <thead><tr><th scope="col">Programme</th><th scope="col">Where</th><th scope="col">Length</th><th scope="col">Tuition</th><th scope="col">Next deadline</th></tr></thead>
            <tbody>
            {shown.map((r) => {
              const n = next(r);
              return (
                <tr key={r.id}>
                    <th scope="row"><a href={`/universities/${r.id}`}>{r.school}</a><span>{r.programme}</span></th>
                    <td><small aria-hidden="true">Where</small>{r.place}</td>
                    <td><small aria-hidden="true">Length</small>{r.months ? `${r.months} months` : 'Not confirmed'}</td>
                    <td><small aria-hidden="true">Tuition</small>{r.tuition ?? 'Not confirmed'}</td>
                    <td><small aria-hidden="true">Next deadline</small>{n ? <>{day(n.date)}{/visa|scholarship|applicants|remain/i.test(n.name) && <em>{n.name}</em>}</> : r.rounds.length ? 'Closed for this intake' : r.deadline ? 'Rolling' : 'Not confirmed'}</td>
                </tr>
              );
            })}
            </tbody>
          </table>
        ) : (
          <div className="none">
            <p>Nothing matches. We list {rows.length} programmes, not every school, so check the spelling or clear the filters.</p>
            <button className="button" type="button" onClick={clear}>Clear filters</button>
          </div>
        )}
      </div>
    </Theme>
  );
}
