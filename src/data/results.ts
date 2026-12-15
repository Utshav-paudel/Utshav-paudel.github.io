/**
 * Headline results shown at the top of the homepage. One number per card,
 * each one something a reader can check against the experience section or a
 * public link. Keep it to three.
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
    metric: "97.8%",
    label: "on a benchmark of hard clinical questions",
    title: "Hybrid RAG for clinical Q&A",
    body: "Multi-hop reasoning with context caching. A prototype is in testing with EASL members.",
    context: "MedForce AI · 2025 to now",
  },
  {
    metric: "97% vs 85%",
    label: "answer accuracy vs. baseline",
    title: "Clinical RAG over EASL liver guidelines",
    body: "An earlier, separate system. Simple questions go to embedding search, complex ones to page-indexed RAG. End-to-end latency cut by 50%.",
    context: "Digital-Dandelion · 2024 to 2025",
  },
  {
    metric: "89% to 95%",
    label: "classification accuracy",
    title: "Scoring 30,000+ dental websites",
    body: "EfficientNet classifier on GCP, improved with targeted augmentation and an architecture change.",
    context: "Digital-Dandelion · 2024 to 2025",
  },
];
