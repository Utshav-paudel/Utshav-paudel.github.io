/**
 * Shared look for the project diagrams. Same boxes and arrows as
 * src/components/RouteDiagram.astro, so /projects and /work read as one site.
 * Diagrams are plain HTML: they reflow on a phone and follow the light/dark theme.
 */
export const box =
  "rounded-lg border border-parchment-border dark:border-ember-border bg-parchment-50 dark:bg-ember-900 px-3 py-2.5 text-center";
/** The step the page is about. */
export const boxAccent = `${box} border-blue-300 dark:border-blue-800`;
export const title = "text-[14px] font-medium text-ink-900 dark:text-ink-100 leading-snug";
export const note = "mt-0.5 text-[12.5px] text-ink-600 dark:text-ink-400 leading-snug";
export const tag =
  "font-mono text-[10.5px] uppercase tracking-wider text-blue-700 dark:text-blue-400";
export const arrow =
  "block text-center font-mono text-ink-400 dark:text-ink-500 leading-none py-1.5 select-none";
/** A short label that sits on an arrow. */
export const arrowLabel =
  "block text-center font-mono text-[10.5px] text-ink-500 dark:text-ink-400 leading-snug pb-2 -mt-0.5";
/** Repo ids and other long unbroken strings: allowed to wrap anywhere. */
export const id =
  "mt-1 font-mono text-[11px] text-ink-500 dark:text-ink-400 leading-snug [overflow-wrap:anywhere]";
export const caption =
  "mt-3 text-center font-mono text-[11px] text-ink-500 dark:text-ink-400";
export const figure = "not-prose font-sans my-8";
