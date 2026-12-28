export interface Service {
  id: string;
  name: string;
  situation: string;
  summary: string;
  includes: string[];
  excludes?: string;
  /** Set to a full, all-in price such as '£250 / ₹27,000'. Leave null to show the quote message. */
  price: string | null;
}

export const quoteMessage = 'Quoted in writing after your free call';

export const services: Service[] = [
  {
    id: 'cv-review',
    name: 'CV review and positioning',
    situation: 'My CV undersells me',
    summary: 'For applicants who can handle the essays but want the CV to carry its weight.',
    includes: [
      'Detailed feedback on your CV',
      'Three 15-minute follow-up calls',
      'Suggestions for courses, certifications and publications',
      'Three months of questions answered',
    ],
    price: null,
  },
  {
    id: 'application-review',
    name: 'Application review',
    situation: 'I have drafts and a deadline',
    summary: 'For this cycle’s applicants with essays and references already under way.',
    includes: [
      'Feedback on essays, short answers and recommendation letters',
      'Comments in the document, line by line',
      'Up to four review sessions',
    ],
    excludes: 'CV review is separate.',
    price: null,
  },
  {
    id: 'end-to-end',
    name: 'End-to-end support',
    situation: 'I’m applying this cycle and starting now',
    summary: 'For applicants who want one adviser from the first shortlist to the last submission.',
    includes: [
      'Application strategy and programme shortlist',
      'CV review',
      'Application review',
      'Mentoring through to submission',
    ],
    price: null,
  },
  {
    id: 'mentorship',
    name: 'Future-cycle mentorship',
    situation: 'I’m applying next year or later',
    summary: 'For applicants with time to build a stronger profile before they apply.',
    includes: [
      'Long-term strategy and profile building',
      'Programme shortlist and CV review',
      'Full support for two applications',
    ],
    price: null,
  },
];
