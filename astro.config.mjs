import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwind from "@astrojs/tailwind";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// The live site answers on the www host (the bare domain redirects to it), so
// canonical URLs, the sitemap, the RSS feed and link previews all use www.
// public/robots.txt repeats this host in its Sitemap line. Change both together.
const SITE = "https://utshavpaudel.com.np";

/**
 * Slugs of the entries in a content collection that are not drafts.
 * The sitemap is built from this list, so a draft can never be listed, even in
 * a SHOW_DRAFTS=1 preview build where the draft pages themselves are rendered.
 */
function publishedSlugs(collection) {
  const dir = fileURLToPath(new URL(`./src/content/${collection}/`, import.meta.url));
  if (!existsSync(dir)) return new Set();
  const slugs = new Set();
  for (const file of readdirSync(dir, { recursive: true })) {
    const name = String(file).replaceAll("\\", "/");
    if (!/\.mdx?$/.test(name)) continue;
    const source = readFileSync(join(dir, name), "utf8");
    const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
    if (/^draft:\s*["']?true["']?\s*$/m.test(frontmatter)) continue;
    const custom = frontmatter.match(/^slug:\s*["']?([^"'\r\n]+)["']?\s*$/m)?.[1];
    slugs.add((custom ?? name.replace(/\.mdx?$/, "")).trim().toLowerCase());
  }
  return slugs;
}

const published = { blog: publishedSlugs("blog"), work: publishedSlugs("work") };

/** Only real, public, finished pages belong in the sitemap. */
function inSitemap(page) {
  const path = new URL(page).pathname;
  // Private tools and the error page. (Files in public/ are never listed by the
  // integration anyway. This is a second lock on the same door.)
  if (/^\/(gym|focus|404)(\/|$)/.test(path)) return false;
  const section = path.match(/^\/(blog|work)\/(?:(.+?)\/?)?$/);
  if (section) {
    const [, collection, slug] = section;
    // The index of an empty section says nothing yet. Leave it out until a
    // post or case study is published.
    if (!slug) return published[collection].size > 0;
    return published[collection].has(decodeURIComponent(slug).toLowerCase());
  }
  return true;
}

/**
 * The host tells browsers to keep scripts and styles for hours, so a fix to the
 * gym pages could take that long to arrive. Each built page asks for its files
 * by content hash instead: when a file changes, its address changes with it.
 */
const freshGymAssets = {
  name: "fresh-gym-assets",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const root = fileURLToPath(dir);
      for (const page of ["gym/index.html", "gym/panda/index.html"]) {
        const file = join(root, page);
        const html = readFileSync(file, "utf8").replace(/"(\/gym\/assets\/[\w.-]+\.(?:js|css))"/g, (_, path) => {
          const hash = createHash("sha256").update(readFileSync(join(root, path))).digest("hex").slice(0, 10);
          return `"${path}?v=${hash}"`;
        });
        writeFileSync(file, html);
      }
    },
  },
};

export default defineConfig({
  site: SITE,
  integrations: [mdx(), tailwind({ applyBaseStyles: false }), sitemap({ filter: inSitemap }), freshGymAssets],
  markdown: {
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
      wrap: true,
    },
  },
});
