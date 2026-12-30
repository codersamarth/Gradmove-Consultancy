# GradMove website

Static site built with [Astro](https://astro.build). Every page is a real HTML file, so each address works when opened directly.

## Run it

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # writes dist/
```

## Change the content

| To change | Edit |
| --- | --- |
| Prices and what each service includes | `src/data/services.ts` |
| Testimonials | `src/data/testimonials.ts` |
| Booking link, email, social links, menu | `src/data/site.ts` |
| Blog posts | add a Markdown file to `src/content/blog/`; copy the heading block from an existing post |
| University facts | `src/data/universities.json`; every fact carries its source link and the date it was checked |
| Comparison guides (`/guides/...`) | `src/data/guides.ts`; the tables come from the university facts |
| Search titles and descriptions | the `<Base title=... description=...>` line on each page; programme pages use `searchText` in `src/data/guides.ts` |
| Colours and type | `src/styles/global.css` |
| The CV exercise on the homepage | `src/components/FixTheCv.astro` |
| CV maker tips, examples and statistics | `src/data/cv-maker.ts` |
| Free tools list (homepage and `/free-tools`) | `tools` in `src/data/site.ts` |
| Video practice questions and tips | `src/practice/questions.ts` |
| Deadline planner task list and timings | `src/planner/plan.ts`; the dates come from the university facts |
| CV maker colours | the variables at the top of the styles in `src/pages/cv-maker.astro` |

A service with `price: null` shows "Quoted in writing after your free call". Set it to a full, all-in price to show that instead.

A university fact set to `null` shows "Not confirmed. Check with the school". Leave it that way rather than guessing.

## Design rules

- Colours come from the scheme named by `data-scheme` on `<html>` in `src/layouts/Base.astro`: `blue`, `plum` or `gold`. If you change it, update `theme-color`, `public/favicon.png` and `public/share.png` to match.
- Anybody (narrow, heavy) is for headlines, Instrument Sans for everything GradMove says, and Literata only for applicants' own words.
- The accent colour marks the main action on a page. The university filters use [Astryx](https://github.com/meta/astryx) and load only on that page.
- Pieces of paper are the idea: the fan of papers on the homepage is the one showpiece. Panels have square corners and buttons only a slight one (`--control`). Lists and facts are ruled rows or real tables, not cards.
- Headlines say what the page is, with no slogan and no full stop.
- Motion answers something the visitor does, or shows how far they've read. Nothing fades in on scroll. Sources and licences are in `THIRD-PARTY.md`.
- No unexplained numbers, countdowns or guarantees.

## CV maker

`/cv-maker` runs entirely in the visitor's browser. Nothing they type is sent anywhere; the draft is kept in their browser's local storage.

- `src/cv/layout.ts` positions every line. The preview and the PDF both draw its result, so they always match.
- `src/cv/pdf.ts` holds the PDF library and loads only when someone downloads.
- `src/cv/fonts` holds the CV font, with its licence. If you replace it, update the character list in `src/cv/text.ts`.

## Deadline planner and video practice

- Both run entirely in the visitor's browser. Plans are saved in local storage. Recordings are never uploaded or saved unless the visitor saves them.
- Calendar events are all-day events with fixed ids, so time zones can't move a date and importing the file twice doesn't add duplicates.
- A shared plan link carries the schools and dates in the address, using round names. If you rename a round, old links move to the next open round.
- `src/data/search.ts` is the search used by both the university list and the planner.

## Search

- `url` in `src/data/site.ts` sets the address used in canonical tags, the sitemap, `robots.txt` and structured data. It must match the address the domain settles on: if `www` redirects to the bare domain, remove `www` there and in `vercel.json`.
- `src/data/schema.ts` holds the structured data. It repeats only what the pages say. Don't add ratings or review markup for our own testimonials.
- If you change a school's GMAT policy, update `testPolicy` in `src/data/guides.ts` too. The build stops if a new programme with a test fact is missing from it.
- `vercel.json` sends the old `gradmove-site.vercel.app` address to the real domain. This works only if the new site is deployed to that same Vercel project.

## Security and privacy

- `vercel.json` sets the security headers. The content policy lets pages load from and send to this site only, so an analytics script, embed or form service won't work until its address is added there.
- `src/pages/privacy.astro` says the site sets no cookies, has no analytics and never receives what people type into the tools. Update it before adding anything that changes that.
- Keep client documents, keys and passwords out of this repository, even when it's private.

## Deploy

Import the repository in Vercel; it detects Astro. `vercel.json` handles clean addresses and sends the old `/pricing` page to `/services`.
- The logo is Samarth's own artwork (`src/assets/gradmove-logo.png`, gold on transparent). Use it on black only, and don't redraw or recolour it. `public/favicon.png`, `apple-touch-icon.png`, `logo.png` and `share.png` are made from it.
