/**
 * Project write-ups backed by an Astro content collection (src/content/projects/*.mdx).
 * A write-up is tied to its card in src/data/projects.ts by filename: the card's
 * `slug` is the `.mdx` filename without the extension.
 */
import { getCollection, type CollectionEntry } from "astro:content";
import { showDrafts } from "../../lib/drafts.ts";
import { projects, type Project } from "../../data/projects.ts";

export type ProjectEntry = CollectionEntry<"projects">;

/** Marker for a blank that still needs filling in. A published page must have none. */
const TODO_MARKER = "[TODO";

/** Published write-ups, in the order their cards appear in src/data/projects.ts. */
export async function listProjectPages(): Promise<ProjectEntry[]> {
  const entries = await getCollection("projects", ({ data }) => showDrafts || !data.draft);
  for (const entry of entries) {
    if (!entry.data.draft && entry.body.includes(TODO_MARKER)) {
      throw new Error(
        `src/content/projects/${entry.id} is published but still contains ${TODO_MARKER} ...] blanks. ` +
          "Fill them in or delete them, or set draft: true.",
      );
    }
  }
  const cardOrder = (slug: string) => {
    const i = projects.findIndex((p) => p.slug === slug);
    return i === -1 ? projects.length : i;
  };
  return entries.sort(
    (a, b) =>
      cardOrder(a.slug) - cardOrder(b.slug) ||
      b.data.publishedAt.getTime() - a.data.publishedAt.getTime(),
  );
}

/** The card for a write-up, if src/data/projects.ts has one with the same slug. */
export function cardFor(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

/** `/projects/<slug>/` when that write-up is published, otherwise undefined. */
export async function projectHref(slug?: string): Promise<string | undefined> {
  if (!slug) return undefined;
  const pages = await listProjectPages();
  return pages.some((p) => p.slug === slug) ? `/projects/${slug}/` : undefined;
}
