import { site } from './site';

/** Structured data for search engines. State only what the pages themselves say: no ratings, reviews or prices. */
const organisationId = `${site.url}/#organisation`;
const founderId = `${site.url}/about#samarth`;

export const organisation = {
  '@type': 'ProfessionalService',
  '@id': organisationId,
  name: 'GradMove Consultancy',
  alternateName: 'GradMove',
  url: `${site.url}/`,
  logo: `${site.url}/logo.png`,
  image: `${site.url}/share.png`,
  email: site.email,
  description: 'One-to-one admissions advice for Master in Management and MSc applicants.',
  foundingDate: '2026-02',
  founder: { '@id': founderId, '@type': 'Person', name: 'Samarth Lakhanpal' },
  areaServed: 'Worldwide',
  knowsAbout: ['Master in Management admissions', 'MSc admissions', 'Admissions CVs', 'Application essays'],
  sameAs: [site.linkedin, site.instagram],
};

export const website = {
  '@type': 'WebSite', '@id': `${site.url}/#website`, url: `${site.url}/`, name: 'GradMove', inLanguage: 'en-GB', publisher: { '@id': organisationId },
};

export const founder = {
  '@type': 'Person', '@id': founderId, name: 'Samarth Lakhanpal', jobTitle: 'Founder', url: `${site.url}/about`, worksFor: { '@id': organisationId },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Queen Mary University of London' },
};

export interface Crumb { name: string; path: string }
/** The trail above the current page, then the page itself last. */
export const breadcrumbs = (crumbs: Crumb[], canonical: string) => ({
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: i === crumbs.length - 1 ? canonical : new URL(c.path, site.url).href })),
});

export const blogPosting = (post: { title: string; summary: string; date: string; path: string; byFounder?: boolean }) => ({
  '@type': 'BlogPosting', headline: post.title, description: post.summary, datePublished: post.date, inLanguage: 'en-GB',
  mainEntityOfPage: new URL(post.path, site.url).href, image: `${site.url}/share.png`,
  author: post.byFounder ? { '@id': founderId, '@type': 'Person', name: 'Samarth Lakhanpal' } : { '@id': organisationId }, publisher: { '@id': organisationId },
});
