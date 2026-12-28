import { programmes, type Programme } from './universities';

export type Column = 'tuition' | 'deadlines' | 'tests';
export interface Group { heading: string; intro?: string; programmes: Programme[] }
export interface Guide {
  id: string; title: string; heading: string; description: string; lead: string; label: string;
  answer: string[]; columns: Column[]; groups: Group[]; cta: string;
}

const mims = programmes.filter((p) => p.type === 'MiM');
const bySchool = (a: Programme, b: Programme) => a.school.localeCompare(b.school, 'en') || a.programme.localeCompare(b.programme, 'en');
const lastRound = (p: Programme) => p.facts.deadlines?.rounds?.map((r) => r.date).sort().at(-1) ?? '';
/** Orders by whole-programme cost within one country, where every amount is in the same currency. */
const byCost = (a: Programme, b: Programme) => (a.facts.tuition?.amount ?? Infinity) - (b.facts.tuition?.amount ?? Infinity) || bySchool(a, b);
const inCountry = (country: string) => mims.filter((p) => p.country === country).sort(byCost);
const months = (list: Programme[]) => { const m = list.map((p) => p.durationMonths).filter((n) => n !== null); return [Math.min(...m), Math.max(...m)]; };

/** How each school treats the GMAT, read from its `tests` fact. Update both together. */
type TestPolicy = 'open' | 'alternative' | 'exempt' | 'needed' | 'unclear';
const testPolicy: Record<string, TestPolicy> = {
  'cambridge-mphil-management': 'open', 'imperial-mim': 'open', 'mannheim-mim': 'open', 'nova-imm': 'open', 'sjtu-antai-mib': 'open',
  'vse-cems': 'open', 'ieseg-mim': 'open', 'catolica-lisbon-mim': 'open', 'phbs-mim': 'open',
  'ie-mim': 'alternative', 'bocconi-im': 'alternative', 'esade-mim': 'alternative', 'edhec-mim': 'alternative', 'iese-mim': 'alternative',
  'emlyon-mim': 'alternative', 'vlerick-ims': 'alternative',
  'lse-global-mim': 'exempt', 'lse-mim': 'exempt', 'kellogg-mim': 'exempt', 'michigan-ross-mm': 'exempt', 'duke-mms': 'exempt', 'sydney-mm-cems': 'exempt',
  'insead-mim': 'needed', 'essec-mim': 'needed', 'lbs-mim': 'needed', 'hec-mim': 'needed', 'escp-mim': 'needed', 'sse-mib': 'needed',
  'skema-mim': 'needed', 'whu-mim': 'needed', 'st-gallen-sim': 'needed', 'rsm-cems': 'needed',
  'rabat-mim': 'unclear', 'psb-mim': 'unclear',
};
const withPolicy = (policy: TestPolicy) => mims.filter((p) => {
  const found = p.facts.tests ? testPolicy[p.id] : 'unclear';
  if (!found) throw new Error(`Add ${p.id} to testPolicy in src/data/guides.ts`);
  return found === policy;
}).sort(bySchool);

const fixed = mims.filter((p) => lastRound(p)).sort((a, b) => lastRound(a).localeCompare(lastRound(b)) || bySchool(a, b));
const rolling = mims.filter((p) => p.facts.deadlines && !lastRound(p)).sort(bySchool);
const noDeadline = mims.filter((p) => !p.facts.deadlines).sort(bySchool);

const countries = [...new Set(mims.map((p) => p.country))].sort((a, b) => a.localeCompare(b, 'en'));
const countryNames: Record<string, string> = { UK: 'United Kingdom', USA: 'United States' };
const uk = inCountry('UK'), france = inCountry('France');
const open = withPolicy('open'), alternative = withPolicy('alternative');

export const guides: Guide[] = [
  {
    id: 'mim-deadlines',
    label: 'MiM deadlines',
    title: 'MiM application deadlines for 2027 entry | GradMove',
    heading: 'MiM deadlines for 2027 entry',
    description: `Every round for ${fixed.length + rolling.length} Master in Management programmes, including INSEAD, HEC, LBS and ESSEC. Each date links to the school’s own page.`,
    lead: `Every round we could confirm, for ${fixed.length + rolling.length} Master in Management programmes. Rounds that have closed are marked.`,
    answer: [
      'Most European schools with rounds open them between September and November and take their last applications between April and June. Other schools read applications as they arrive, so places can go before any deadline does.',
      'The last round isn’t always open to you. Several schools ask people who need a visa to apply earlier, and that’s noted beside the dates.',
    ],
    columns: ['deadlines'],
    groups: [
      { heading: 'Fixed deadlines', intro: 'Sorted by the last date listed, earliest first.', programmes: fixed },
      { heading: 'Rolling admissions', intro: 'These schools read applications as they arrive.', programmes: rolling },
      { heading: 'Not confirmed', intro: 'We couldn’t find a deadline on these schools’ own pages.', programmes: noDeadline },
    ],
    cta: 'Not sure which round to aim for?',
  },
  {
    id: 'mim-gmat-requirements',
    label: 'GMAT requirements',
    title: 'MiM without the GMAT, and who requires it | GradMove',
    heading: 'Which MiMs need the GMAT?',
    description: `See which Master in Management programmes don’t need a GMAT or GRE, which take their own test instead, and which require a score. Linked to each school.`,
    lead: `${open.length} of the ${mims.length} programmes we list don’t need a GMAT or GRE, and ${alternative.length} more let you sit the school’s own test instead.`,
    answer: [
      '“Not required” rarely means “ignored”. At some of these schools a good score still adds weight, so read the wording beside each one before you decide to skip the test.',
      'Among the schools that do want a score, INSEAD, LBS, HEC and ESCP say they have no minimum. LBS recommends 555 or above.',
    ],
    columns: ['tests'],
    groups: [
      { heading: 'You can apply without a GMAT or GRE', programmes: open },
      { heading: 'You can take the school’s own test instead', programmes: alternative },
      { heading: 'Required, but some applicants are exempt', programmes: withPolicy('exempt') },
      { heading: 'A score is required or used to select', programmes: withPolicy('needed') },
      { heading: 'Not confirmed', intro: 'These schools’ pages didn’t give us a clear GMAT or GRE policy. That doesn’t mean there isn’t one.', programmes: withPolicy('unclear') },
    ],
    cta: 'Wondering if your score is enough?',
  },
  {
    id: 'mim-fees',
    label: 'MiM fees',
    title: 'MiM tuition fees compared by country | GradMove',
    heading: 'What a MiM costs',
    description: `Tuition for Master in Management programmes in ${countries.length} countries, from Germany and Austria to the UK and US, in each school’s own words and linked to its page.`,
    lead: `Tuition for ${mims.filter((p) => p.facts.tuition).length} programmes, by country, as each school states it.`,
    answer: [
      'The gap is wide. Public universities such as Mannheim, WU Vienna and St.Gallen charge by the semester, while INSEAD, HEC, ESSEC, Imperial and LBS charge more than €50,000 or £50,000 for the whole programme.',
      'Check whether a figure covers a year or the full degree, and which rate applies to you. Some schools charge students from outside the EU or UK more, and others charge everyone the same. Living costs aren’t included.',
    ],
    columns: ['tuition'],
    groups: countries.map((c) => ({ heading: countryNames[c] ?? c, programmes: inCountry(c) })),
    cta: 'Trying to fit a shortlist to a budget?',
  },
  {
    id: 'mim-uk',
    label: 'MiM in the UK',
    title: 'MiM in the UK: fees, deadlines and GMAT | GradMove',
    heading: 'Master in Management in the UK',
    description: `Compare ${uk.length} UK Master in Management programmes, including LBS, LSE, Imperial, Cambridge and UCL: tuition, 2027 deadlines and GMAT rules, with sources.`,
    lead: `${uk.length} programmes side by side, including LBS, LSE, Imperial, Cambridge, UCL and Warwick.`,
    answer: [
      `UK programmes here run from ${months(uk)[0]} to ${months(uk)[1]} months, and most take a year. Many are called an MSc or MPhil in Management, not a MiM, so search for both.`,
      'Fee rules differ. Warwick and Manchester charge UK students less, while LSE, UCL and Cambridge charge home and overseas students the same.',
      'Imperial and Cambridge don’t require a GMAT or GRE. LSE requires one unless your degree is from the UK.',
    ],
    columns: ['tuition', 'deadlines', 'tests'],
    groups: [{ heading: 'UK programmes', intro: 'The lowest total tuition for overseas students is first.', programmes: uk }],
    cta: 'Choosing between UK schools?',
  },
  {
    id: 'mim-france',
    label: 'MiM in France',
    title: 'MiM in France: fees, deadlines and GMAT | GradMove',
    heading: 'Master in Management in France',
    description: `Compare ${france.length} French Master in Management programmes, including HEC, ESSEC, INSEAD and ESCP: tuition, 2027 deadlines and accepted tests, with sources.`,
    lead: `${france.length} programmes side by side, including HEC Paris, ESSEC, INSEAD, ESCP and EDHEC.`,
    answer: [
      `French programmes here run from ${months(france)[0]} to ${months(france)[1]} months, and most take two years. At some schools the MiM is the last two years of a longer Grande École programme, which graduates can join directly.`,
      'Several schools accept the TAGE MAGE, a French management test, as well as the GMAT and GRE. ESSEC, ESCP, EDHEC, emlyon and SKEMA also list the CAT.',
      'Schools often run separate routes for students already in the French system. Read the note beside each date to see who it’s for.',
    ],
    columns: ['tuition', 'deadlines', 'tests'],
    groups: [{ heading: 'French programmes', intro: 'The lowest total tuition for non-EU students is first.', programmes: france }],
    cta: 'Choosing between French schools?',
  },
];

/** Guides worth linking from a programme page. */
export const guidesFor = (p: Programme) => (p.type === 'MiM'
  ? guides.filter((g) => (g.id === 'mim-uk' ? p.country === 'UK' : g.id === 'mim-france' ? p.country === 'France' : true))
  : []);

/** Up to four others of the same type, starting with the same country. */
export const related = (p: Programme) => {
  const others = programmes.filter((q) => q.id !== p.id && q.type === p.type);
  return [...others.filter((q) => q.country === p.country), ...others.filter((q) => q.country !== p.country)].slice(0, 4);
};

/** School names as people type them, for page titles. The full name is used where none is listed. */
const shortNames: [RegExp, string][] = [
  [/^lse-/, 'LSE'], [/^oxford-/, 'Oxford'], [/^cambridge-/, 'Cambridge'], [/^imperial-/, 'Imperial'], [/^warwick-/, 'Warwick'], [/^manchester-/, 'Manchester'],
  [/^essec-/, 'ESSEC'], [/^escp-/, 'ESCP'], [/^edhec-/, 'EDHEC'], [/^skema-/, 'SKEMA'], [/^emlyon-/, 'emlyon'], [/^ieseg-/, 'IÉSEG'], [/^ie-/, 'IE'], [/^iese-/, 'IESE'], [/^esade-/, 'Esade'],
  [/^st-gallen-/, 'St.Gallen'], [/^bocconi-/, 'Bocconi'], [/^rsm-/, 'RSM'], [/^nova-/, 'Nova SBE'], [/^catolica-/, 'Católica Lisbon'], [/^vlerick-/, 'Vlerick'], [/^whu-/, 'WHU'], [/^vse-/, 'VSE Prague'],
  [/^iimb-/, 'IIM Bangalore'], [/^sjtu-/, 'SJTU Antai'], [/^phbs-/, 'PHBS'], [/^kellogg-/, 'Kellogg'], [/^michigan-/, 'Michigan Ross'], [/^duke-/, 'Duke'], [/^mit-/, 'MIT Sloan'],
  [/^berkeley-/, 'Berkeley Haas'], [/^ucla-/, 'UCLA Anderson'], [/^yale-/, 'Yale'], [/^sse-/, 'SSE'], [/^mannheim-mim/, ''],
];
export const shortSchool = (p: Programme) => shortNames.find(([id]) => id.test(p.id))?.[1] ?? p.school;

const sentences = (parts: (string | undefined | false)[]) => parts.filter(Boolean).map((s) => `${(s as string).replace(/\.$/, '')}.`);
/** Search title and description for a programme page, promising only the facts the page has. */
export const searchText = (p: Programme) => {
  const { tuition, deadlines, tests } = p.facts;
  const name = [shortSchool(p), p.programme.replace(/ \(.*?\)$|,.*$/, '')].filter(Boolean).join(' ');
  const covers = [tuition && 'fees', deadlines && 'deadlines', /GMAT/.test(tests?.value ?? '') && 'GMAT'].filter(Boolean).join(', ');
  const title = covers ? `${name}: ${covers}` : name;
  let description = '';
  for (const s of sentences([`${p.programme} at ${p.school}`, tuition && `Tuition: ${tuition.value}`, deadlines && `Deadlines: ${deadlines.value.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}`, tests?.value, 'Every fact links to the school’s own page'])) {
    if (description.length + s.length < 175) description += (description ? ' ' : '') + s;
  }
  return { name, title: title.length > 52 ? title : `${title} | GradMove`, description };
};
