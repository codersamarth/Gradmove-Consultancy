import type { SectionKey } from '../cv/model';

/** Every figure here must link to its source. Checked 28 December 2026. */
export const cvFacts = [
  {
    figure: '1 page',
    text: '“Ideally your CV should be one page.” Advice to Master’s applicants from',
    source: 'HEC Paris',
    href: 'https://www.hec.edu/fr/node/15352894',
  },
  {
    figure: '7.4 seconds',
    text: 'is how long recruiters spent on a first look at a CV, on average. Clear, simple layouts did best.',
    source: 'Ladders eye-tracking study, 2018',
    href: 'https://csuglobal.edu/sites/default/files/blog-files/theladders-eyetracking-studyc2.pdf',
  },
  {
    figure: '8% more',
    text: 'hires among jobseekers given writing help on their CV, in a trial of nearly half a million people.',
    source: 'Management Science',
    href: 'https://pubsonline.informs.org/doi/fpi/10.1287/mnsc.2024.04528',
  },
];

interface SectionCopy {
  tip: string;
  weak: string;
  strong: string;
  add: string;
  labels: { org: string; about?: string; title: string; bullets: string };
  placeholders: { org: string; about?: string; title: string; start: string; end: string };
}

export const sectionCopy: Record<SectionKey, SectionCopy> = {
  education: {
    tip: 'Most recent first. Give your grade, and your rank if it’s a good one. Schools see your transcript, so don’t hide a low grade. Put a stronger recent result beside it.',
    weak: 'Studied a range of economics modules and achieved good grades.',
    strong: 'Ranked 6th of 180 in second year; dissertation on how bus fares affect youth employment.',
    add: 'Add another school',
    labels: { org: 'School or university', title: 'Degree and result', bullets: 'Awards, rank, key modules' },
    placeholders: { org: 'Northfield University', title: 'BSc Economics, First Class (expected)', start: 'Sep 2024', end: 'Jul 2027' },
  },
  experience: {
    tip: 'Say what you did, then what changed because of it. Two or three bullets for each role is enough. Shops, call centres, factories and family firms all count. If you run your own business, name it and put “Founder” as your role.',
    weak: 'Responsible for helping the team with pricing analysis.',
    strong: 'Built a pricing model for a 12-store grocer that found £85,000 in yearly margin.',
    add: 'Add another role',
    labels: { org: 'Organisation', about: 'What it does (optional)', title: 'Your role', bullets: 'What you did and what changed' },
    placeholders: { org: 'Harbour & Finch', about: 'Regional retail consultancy, 45 staff', title: 'Strategy Intern', start: 'Jun 2026', end: 'Aug 2026' },
  },
  leadership: {
    tip: 'Societies, sport, volunteering or anything you started. Show that something was different after you.',
    weak: 'Helped to increase engagement with the society newsletter.',
    strong: 'Replaced event listings with interviews of recent graduates, taking the newsletter from 40 readers a week to 310.',
    add: 'Add another position',
    labels: { org: 'Society, team or charity', title: 'Your position', bullets: 'What you did and what changed' },
    placeholders: { org: 'Northfield Finance Society', title: 'Communications Officer', start: 'Sep 2025', end: 'Present' },
  },
};
