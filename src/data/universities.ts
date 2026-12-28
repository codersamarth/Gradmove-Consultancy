import data from './universities.json';

export interface Fact { value: string; intake?: string | null; source: string; checked: string; note?: string; amount?: number; currency?: string; rounds?: { name: string; date: string }[] }
export type FactKey = 'tuition' | 'applicationFee' | 'scholarships' | 'entryRequirements' | 'tests' | 'english' | 'workExperience' | 'deadlines' | 'classSize' | 'classProfile' | 'startDate';
export interface Programme {
  id: string; school: string; programme: string; type: string; city: string; country: string;
  durationMonths: number | null; officialUrl: string; summary: string; facts: Record<FactKey, Fact | null>;
}

export const programmes = data as unknown as Programme[];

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
  [/^st-gallen-/, 'Sankt Gallen'], [/^phbs-/, 'PHBS'], [/^wu-/, 'Wien'], [/^vse-/, 'Praha'], [/^mit-/, 'Massachusetts Institute of Technology'],
  [/^berkeley-/, 'University of California'], [/^ucla-/, 'University of California'], [/^sjtu-/, 'SJTU'], [/^iimb-/, 'IIM Bangalore'], [/^oxford-/, 'SBS'],
];
/** Everything the search box on /universities matches against. */
export const keywords = (p: Programme) => [
  p.school, p.programme, p.type, p.type === 'MiM' ? 'Master in Management' : 'Masters Finance', p.city, p.country, p.summary,
  p.school.replace(/\(.*?\)/g, '').split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join(''),
  JSON.stringify(p.facts).includes('CEMS') ? 'CEMS' : '',
  ...aliases.filter(([id]) => id.test(p.id)).map(([, names]) => names),
].join(' ');

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
