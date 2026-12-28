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
| Colours and type | `src/styles/global.css` |
| CV maker tips, examples and statistics | `src/data/cv-maker.ts` |
| CV maker colours | the variables at the top of the styles in `src/pages/cv-maker.astro` |
| The CV example on the homepage | `src/components/MarkedUpCv.astro` |

A service with `price: null` shows "Quoted in writing after your free call". Set it to a full, all-in price to show that instead.

## Design rules

- Sans type is GradMove's voice. Serif type is only for applicants' own words.
- Yellow is a highlighter: use it to mark something up, or for the main button on green.
- No unexplained numbers, countdowns or guarantees.

## CV maker

`/cv-maker` runs entirely in the visitor's browser. Nothing they type is sent anywhere; the draft is kept in their browser's local storage.

- `src/cv/layout.ts` positions every line. The preview and the PDF both draw its result, so they always match.
- `src/cv/pdf.ts` holds the PDF library and loads only when someone downloads.
- `src/cv/fonts` holds the CV font, with its licence. If you replace it, update the character list in `src/cv/text.ts`.

## Deploy

Import the repository in Vercel; it detects Astro. `vercel.json` handles clean addresses and sends the old `/pricing` page to `/services`.
