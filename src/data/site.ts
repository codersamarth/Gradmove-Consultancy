export const site = {
  name: 'GradMove',
  /** The one address used for canonical tags, the sitemap, robots.txt and structured data. */
  url: 'https://www.gradmoveconsultancy.com',
  /** Visitor counts. Turn on only after Web Analytics is enabled in the Vercel dashboard. /privacy changes with it. */
  countVisits: false,
  booking: 'https://calendly.com/gradmoveconsultancy-info/30min',
  email: 'info@gradmoveconsultancy.com',
  linkedin: 'https://www.linkedin.com/company/gradmoveconsultancy/',
  instagram: 'https://www.instagram.com/gradmoveconsultancy/',
};

export const nav: { href: string; label: string; also?: string[] }[] = [
  { href: '/services', label: 'Services' },
  { href: '/universities', label: 'Universities' },
  { href: '/free-tools', label: 'Free tools', also: ['/cv-maker', '/deadline-planner', '/video-practice'] },
  { href: '/blog', label: 'Blog' },
  { href: '/about', label: 'About' },
];

/** The free tools, in the order they're shown on /free-tools and the homepage. */
export const tools = [
  { href: '/cv-maker', name: 'CV maker', action: 'Make my CV', text: 'Fill in each slot and download a one-page PDF, set out the way business schools expect.' },
  { href: '/deadline-planner', name: 'Deadline planner', action: 'Plan my deadlines', text: 'Pick your schools. Get the next deadline for each, with a task list, and put them in your phone calendar.' },
  { href: '/video-practice', name: 'Video interview practice', action: 'Practise an answer', text: 'Answer a surprise question against the clock, then watch yourself back.' },
];
