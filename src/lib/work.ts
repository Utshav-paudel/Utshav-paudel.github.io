/**
 * Case studies backed by an Astro content collection (src/content/work/*.mdx).
 */
import { getCollection, type CollectionEntry } from "astro:content";
import { showDrafts } from "./drafts.ts";

export type StudyEntry = CollectionEntry<"work">;

/** Marker for a blank that still needs filling in. A published study must have none. */
const TODO_MARKER = "[TODO";

/** Published studies, newest first. */
export async function listStudies(): Promise<StudyEntry[]> {
  const entries = await getCollection("work", ({ data }) => showDrafts || !data.draft);
  for (const entry of entries) {
    if (!entry.data.draft && entry.body.includes(TODO_MARKER)) {
      throw new Error(
        `src/content/work/${entry.id} is published but still contains ${TODO_MARKER} ...] blanks. ` +
          "Fill them in or delete them, or set draft: true.",
      );
    }
  }
  return entries.sort(
    (a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime(),
  );
}
