import data from './universities.json';

export interface Fact { value: string; intake?: string | null; source: string; checked: string; note?: string; amount?: number; currency?: string; rounds?: { name: string; date: string }[]; /** Last day for a school with rolling admissions. */ closes?: string }
export type FactKey = 'tuition' | 'applicationFee' | 'scholarships' | 'entryRequirements' | 'tests' | 'english' | 'workExperience' | 'deadlines' | 'classSize' | 'classProfile' | 'startDate';
export interface Programme {
  id: string; school: string; programme: string; type: string; city: string; country: string;
  durationMonths: number | null; officialUrl: string; summary: string; facts: Record<FactKey, Fact | null>;
}

/** The data uses straight apostrophes; the pages use curly ones. Links are left alone. */
export const programmes = JSON.parse(JSON.stringify(data), (_, v) => (typeof v === 'string' && !/^https?:/.test(v) ? v.replaceAll("'", '’') : v)) as Programme[];

/** How long it takes. Some schools give a range, which only the summary carries. */
export const lengthOf = (p: Programme) => {
  const range = p.summary.match(/(\d+) to (\d+)-month/);
  return range ? `${range[1]} to ${range[2]} months` : p.durationMonths ? `${p.durationMonths} months` : null;
};

export const factLabels: [FactKey, string][] = [
  ['tuition', 'Tuition'], ['deadlines', 'Deadlines'], ['startDate', 'Start date'], ['applicationFee', 'Application fee'], ['scholarships', 'Scholarships'],
  ['entryRequirements', 'Entry requirements'], ['tests', 'GMAT or GRE'], ['english', 'English test'],
  ['workExperience', 'Work experience'], ['classSize', 'Class size'], ['classProfile', 'Class profile'],
];

/** Leaves the country off when `city` already covers campuses in more than one. */
export const place = (p: Pick<Programme, 'city' | 'country'>) => (/Singapore|European/.test(p.city) ? p.city : `${p.city}, ${p.country}`);

/** Names people type that the listing doesn't spell out. Initials such as LBS are added automatically. */
const aliases: [RegExp, string][] = [
  [/^imperial-/, 'Imperial College London'], [/^ucl-/, 'University College London'], [/^cambridge-/, 'JBS University of Cambridge'],
  [/^st-gallen-/, 'Sankt Saint Gallen'], [/^phbs-/, 'PHBS'], [/^wu-/, 'Wien'], [/^vse-/, 'Praha'], [/^mit-/, 'Massachusetts Institute of Technology'],
  [/^berkeley-/, 'University of California'], [/^ucla-/, 'University of California'], [/^sjtu-/, 'SJTU'], [/^iimb-/, 'IIM Bangalore'], [/^oxford-/, 'SBS'],
  [/-mfe$/, 'MFE'], [/^nova-/, 'SBE Lisboa'], [/^catolica-/, 'Lisboa'], [/^bocconi-/, 'Milano'], [/^kellogg-/, 'Northwestern University'],
];
const countryNames: Record<string, string> = { UK: 'United Kingdom England Britain', USA: 'US United States of America' };
/** Everything the search box on /universities matches against. */
export const keywords = (p: Programme) => [
  p.school, p.programme, p.type, p.type === 'MiM' ? 'Master in Management' : 'Masters Finance MFin MiF', p.city, p.country, countryNames[p.country] ?? '', p.summary,
  p.school.replace(/\(.*?\)/g, '').split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join(''),
  JSON.stringify(p.facts).includes('CEMS') ? 'CEMS' : '',
  ...aliases.filter(([id]) => id.test(p.id)).map(([, names]) => names),
].join(' ');

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));

/** TOEFL moved to a 1 to 6 scale on 21 January 2026. Explains a lone TOEFL score where the school's own wording doesn't. */
export const toeflScale = (f: Fact) => {
  const score = f.value.match(/TOEFL(?: iBT)? (\d+(?:\.\d)?)/)?.[1];
  if (!score || /scale/.test(f.value + (f.note ?? ''))) return null;
  return Number(score) <= 6
    ? 'This TOEFL score is on the new 1 to 6 scale, used since 21 January 2026.'
    : 'This TOEFL score is on the old scale out of 120. Tests taken since 21 January 2026 use a 1 to 6 scale, so ask the school what it accepts.';
};
