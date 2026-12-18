/**
 * Headline results shown at the top of the homepage. One number per card,
 * each one something a reader can check against the experience section or a
 * public link. Keep it to two or three.
 */
export type Result = {
  /** The number, written the way you'd say it. */
  metric: string;
  /** What the number measures. */
  label: string;
  title: string;
  body: string;
  /** Where and when. */
  context: string;
  links?: { label: string; href: string }[];
  /** Filename (without .mdx) of the case study in src/content/work/. Linked once it is published. */
  caseStudy?: string;
};

export const results: Result[] = [
  {
    metric: "89% to 95%",
    label: "classification accuracy",
    title: "Scoring 30,000+ dental websites",
    body: "EfficientNet classifier on GCP, improved with targeted augmentation and an architecture change.",
    context: "Digital-Dandelion · 2024 to 2025",
  },
  {
    metric: "46,000",
    label: "Nepali news articles collected",
    title: "Corpus for media-representation research",
    body: "Coordinated a 10 to 20 person distributed team building the scrapers; the corpus became the working dataset for the research program.",
    context: "Omdena · 2023",
  },
];
