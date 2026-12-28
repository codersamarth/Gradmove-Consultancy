import data from './universities.json';

export interface Fact { value: string; intake?: string | null; source: string; checked: string; note?: string; amount?: number; currency?: string; rounds?: { name: string; date: string }[] }
export type FactKey = 'tuition' | 'applicationFee' | 'entryRequirements' | 'tests' | 'english' | 'workExperience' | 'deadlines' | 'classSize' | 'classProfile' | 'startDate';
export interface Programme {
  id: string; school: string; programme: string; type: string; city: string; country: string;
  durationMonths: number | null; officialUrl: string; summary: string; facts: Record<FactKey, Fact | null>;
}

export const programmes = data as unknown as Programme[];

export const factLabels: [FactKey, string][] = [
  ['tuition', 'Tuition'], ['deadlines', 'Deadlines'], ['startDate', 'Start date'], ['applicationFee', 'Application fee'],
  ['entryRequirements', 'Entry requirements'], ['tests', 'GMAT or GRE'], ['english', 'English test'],
  ['workExperience', 'Work experience'], ['classSize', 'Class size'], ['classProfile', 'Class profile'],
];

/** Schools with campuses in several countries already name them in `city`. */
export const place = (p: Pick<Programme, 'city' | 'country'>) => (p.city.includes(' and ') ? p.city : `${p.city}, ${p.country}`);

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
