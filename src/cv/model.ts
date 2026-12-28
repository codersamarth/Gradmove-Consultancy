export interface Entry {
  org: string;
  about: string;
  place: string;
  title: string;
  start: string;
  end: string;
  bullets: string[];
}

export const extraFields = [
  { key: 'tests', label: 'Test scores', hint: 'GMAT, GRE, IELTS or TOEFL, with the date if you’re retaking', example: 'GMAT Focus 645 (87th percentile); IELTS 8.0' },
  { key: 'skills', label: 'Technical skills', hint: 'Tools you could be asked about in an interview', example: 'Excel (financial modelling), Python, Power BI' },
  { key: 'certificates', label: 'Certifications', hint: 'Name the provider', example: 'Financial Markets, Yale University (Coursera)' },
  { key: 'languages', label: 'Languages', hint: 'Add your level to each one', example: 'English (fluent), Hindi (native), French (B1)' },
  { key: 'projects', label: 'Projects', hint: 'Something you made or ran yourself', example: 'Built a budgeting app used by 60 students in my halls' },
  { key: 'interests', label: 'Interests', hint: 'Be specific enough to start a conversation', example: 'Half-marathons (1h 52m), regional Indian cooking' },
  { key: 'work', label: 'Work authorisation', hint: 'Only if a school or employer asks for it', example: 'Indian citizen; UK Graduate visa until July 2028' },
] as const;

export type ExtraKey = (typeof extraFields)[number]['key'];
export type SectionKey = 'education' | 'experience' | 'leadership';

export interface Cv {
  name: string;
  email: string;
  phone: string;
  city: string;
  linkedin: string;
  education: Entry[];
  experience: Entry[];
  leadership: Entry[];
  extra: Record<ExtraKey, string>;
}

export const sectionTitles: Record<SectionKey | 'extra', string> = {
  education: 'Education',
  experience: 'Professional experience',
  leadership: 'Leadership experience',
  extra: 'Additional information',
};

export const sections: SectionKey[] = ['education', 'experience', 'leadership'];

export const blankEntry = (): Entry => ({ org: '', about: '', place: '', title: '', start: '', end: '', bullets: [''] });

const blankExtra = () => Object.fromEntries(extraFields.map((f) => [f.key, ''])) as Record<ExtraKey, string>;

export const blankCv = (): Cv => ({
  name: '', email: '', phone: '', city: '', linkedin: '',
  education: [blankEntry()], experience: [blankEntry()], leadership: [blankEntry()],
  extra: blankExtra(),
});

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Rebuilds a CV from saved data, ignoring anything that doesn't have the expected shape. */
export function reviveCv(saved: unknown): Cv {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const cv = blankCv();
  for (const k of ['name', 'email', 'phone', 'city', 'linkedin'] as const) cv[k] = str(s[k]);
  for (const k of sections) {
    if (!Array.isArray(s[k])) continue;
    cv[k] = (s[k] as unknown[]).map((raw) => {
      const e = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      const bullets = Array.isArray(e.bullets) ? e.bullets.map(str) : [];
      return {
        org: str(e.org), about: str(e.about), place: str(e.place), title: str(e.title),
        start: str(e.start), end: str(e.end), bullets: bullets.length ? bullets : [''],
      };
    });
  }
  const extra = (s.extra && typeof s.extra === 'object' ? s.extra : {}) as Record<string, unknown>;
  for (const f of extraFields) cv.extra[f.key] = str(extra[f.key]);
  return cv;
}

export const entryHasContent = (e: Entry) =>
  [e.org, e.about, e.place, e.title, e.start, e.end, ...e.bullets].some((v) => v.trim());

export const cvHasContent = (cv: Cv) =>
  [cv.name, cv.email, cv.phone, cv.city, cv.linkedin, ...Object.values(cv.extra)].some((v) => v.trim()) ||
  sections.some((k) => cv[k].some(entryHasContent));

/** An invented applicant, shown until the visitor starts typing. */
export const exampleCv: Cv = {
  name: 'Maya Example',
  email: 'maya@example.com',
  phone: '+44 7700 900123',
  city: 'Leeds, United Kingdom',
  linkedin: 'linkedin.com/in/maya-example',
  education: [
    {
      org: 'Northfield University', about: '', place: 'Leeds, United Kingdom',
      title: 'BSc Economics, First Class (expected)', start: 'Sep 2024', end: 'Jul 2027',
      bullets: ['Ranked 6th of 180 in second year; dissertation on how bus fares affect youth employment', 'Relevant modules: Econometrics (78%), Corporate Finance (74%), Game Theory (71%)'],
    },
    {
      org: 'Riverside College', about: '', place: 'Bradford, United Kingdom',
      title: 'A-levels: Mathematics (A*), Economics (A), French (A)', start: 'Sep 2022', end: 'Jun 2024', bullets: [''],
    },
  ],
  experience: [
    {
      org: 'Harbour & Finch', about: 'Regional retail consultancy, 45 staff', place: 'Manchester, United Kingdom',
      title: 'Strategy Intern', start: 'Jun 2026', end: 'Aug 2026',
      bullets: [
        'Built a pricing model for a 12-store grocer that found £85,000 in yearly margin; the client adopted it in 9 stores',
        'Interviewed 24 shoppers and turned the findings into three store layouts, one of which is now being trialled',
      ],
    },
    {
      org: 'Lantern Foods', about: '', place: 'Leeds, United Kingdom',
      title: 'Operations Assistant (part-time)', start: 'Oct 2025', end: 'May 2026',
      bullets: ['Rewrote the weekly stock count so two people could do it instead of four, saving 11 staff hours a week'],
    },
  ],
  leadership: [
    {
      org: 'Northfield Finance Society', about: '', place: 'Leeds, United Kingdom',
      title: 'Communications Officer', start: 'Sep 2025', end: 'Jun 2026',
      bullets: ['Replaced event listings with interviews of recent graduates, taking the newsletter from 40 readers a week to 310', 'Trained two first-years to run it after me'],
    },
  ],
  extra: {
    tests: 'GMAT Focus 645; IELTS 8.0', skills: 'Excel (financial modelling), Stata, Power BI', certificates: '',
    languages: 'English (native), French (B2), Urdu (conversational)', projects: '',
    interests: 'Fell running (three winter 10Ks), restoring second-hand radios', work: '',
  },
};
