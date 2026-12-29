import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    /** For search results, when the summary shown on the page isn’t specific enough. */
    description: z.string().optional(),
    date: z.coerce.date(),
    topic: z.enum(['CV', 'Essays', 'References', 'Choosing a programme', 'Interviews', 'Strategy and law']),
    minutes: z.number(),
    /** Samarth’s own articles from LinkedIn. The link goes to the original, and the byline becomes theirs. */
    linkedin: z.url().optional(),
  }),
});
export const collections = { blog };
