/**
 * Drafts (`draft: true` in a post or case study) are left out of every build.
 * To read one in the browser before publishing, start the dev server with:
 *
 *   SHOW_DRAFTS=1 npm run dev
 *
 * The deploy workflow never sets this, so drafts cannot reach the live site.
 */
export const showDrafts =
  typeof process !== "undefined" && process.env.SHOW_DRAFTS === "1";
