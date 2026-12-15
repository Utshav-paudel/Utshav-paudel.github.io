import { defineCollection, z } from "astro:content";

// Local MDX blog. Each post is a `.mdx` (or `.md`) file under src/content/blog/,
// where the filename becomes the URL slug (/blog/<filename>/). Replaces the old
// build-time Hashnode GraphQL fetch (its free API was retired 2026-05-13).
const blog = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    /** One-line summary shown in listings, meta description, and RSS. */
    brief: z.string().default(""),
    /** Publish date — accepts YYYY-MM-DD or any Date-parseable string. */
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    /** Optional cover image URL (absolute, or a path under /public). */
    coverImage: z.string().optional(),
    /** Set true to keep a post out of the build. */
    draft: z.boolean().default(false),
  }),
});

// Case studies. Each one is a `.mdx` file under src/content/work/ and is served
// at /work/<filename>/. Written for work whose code cannot be shown: the problem,
// the approach, how it was measured, and what went wrong.
const work = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    /** One or two sentences shown in listings and as the meta description. */
    summary: z.string(),
    /** Where the work was done, e.g. "Digital-Dandelion". */
    org: z.string(),
    role: z.string().default(""),
    /** Free text, e.g. "2024 to 2025". */
    period: z.string().default(""),
    /** Up to three headline numbers shown at the top of the study. */
    metrics: z.array(z.object({ value: z.string(), label: z.string() })).max(3).default([]),
    publishedAt: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    /** Set true to keep a study out of the build. */
    draft: z.boolean().default(false),
  }),
});

// Public projects. Each one is a `.mdx` file under src/content/projects/ and is
// served at /projects/<filename>/. The filename must match the `slug` of its card
// in src/data/projects.ts. Written only from public sources: the repo, the model
// card, the dataset card.
const projects = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    /** One or two sentences shown in listings and as the meta description. */
    summary: z.string(),
    /** What Utshav did, e.g. "Project lead, team of three". */
    role: z.string().default(""),
    /** Free text, e.g. "Oct 2025 to Jun 2026". */
    period: z.string().default(""),
    /** Up to three headline numbers shown at the top of the page. */
    metrics: z.array(z.object({ value: z.string(), label: z.string() })).max(3).default([]),
    /** Outside links shown under the title: repo, model card, dataset, demo. */
    links: z
      .array(
        z.object({
          label: z.string(),
          href: z.string().url(),
          kind: z.enum(["github", "model", "dataset", "demo"]).default("demo"),
        }),
      )
      .default([]),
    /** The day the facts on the page were last checked against their sources. */
    checkedAt: z.coerce.date(),
    publishedAt: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    /** Set true to keep a page out of the build. */
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog, work, projects };
