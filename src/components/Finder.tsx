import { useEffect, useMemo, useState } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import './finder.css';

export interface Row {
  id: string; school: string; programme: string; type: string; city: string; country: string; place: string; keywords: string;
  months: number | null; tuition: string | null; amount: number | null; deadline: string | null; rounds: { name: string; date: string }[];
}
const ALL = 'all';
/** Lower case, no accents, punctuation as spaces, so "st gallen" finds "St.Gallen". */
const words = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const day = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));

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
    setCountry(p.get('country') ?? ALL);
    setType(p.get('type') ?? ALL);
    setSort(p.get('sort') ?? 'school');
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
    try { history.replaceState(null, '', p.size ? `?${p}` : location.pathname); } catch { /* sandboxed preview */ }
  }, [ready, query, country, type, sort]);

  const options = (key: 'country' | 'type', all: string) => [
    { value: ALL, label: all },
    ...[...new Set(rows.map((r) => r[key]))].sort().map((v) => ({ value: v, label: v })),
  ];
  const next = (r: Row) => r.rounds.filter((d) => d.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];

  const index = useMemo(() => new Map(rows.map((r) => [r.id, words(r.keywords)])), [rows]);
  const shown = useMemo(() => {
    const q = words(query);
    return rows
      .filter((r) => (country === ALL || r.country === country) && (type === ALL || r.type === type) &&
        q.every((w) => index.get(r.id)!.some((k) => k.startsWith(w))))
      .sort((a, b) => sort === 'deadline'
        ? (next(a)?.date ?? '9999').localeCompare(next(b)?.date ?? '9999') || a.school.localeCompare(b.school)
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
          <p className="tally" aria-live="polite">{shown.length === 1 ? '1 programme' : `${shown.length} programmes`}</p>
        </div>
        <p className="basis">Tuition is shown the way each school quotes it. Some give the whole programme, others a year or a semester.</p>
        {shown.length ? (
          <ul className="results">
            {shown.map((r) => {
              const n = next(r);
              return (
                <li key={r.id}>
                  <a href={`/universities/${r.id}`}>
                    <span className="name"><strong>{r.school}</strong><span>{r.programme}</span></span>
                    <span><small>Where</small>{r.place}</span>
                    <span><small>Length</small>{r.months ? `${r.months} months` : 'Not confirmed'}</span>
                    <span><small>Tuition</small>{r.tuition ?? 'Not confirmed'}</span>
                    <span><small>Next deadline</small>{n ? day(n.date) : r.rounds.length ? 'Closed for this intake' : r.deadline ? 'Rolling' : 'Not confirmed'}</span>
                  </a>
                </li>
              );
            })}
          </ul>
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
