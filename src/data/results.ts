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
    metric: "97.6%",
    label: "mean of 7 runs on 100 EASL-written questions",
    title: "Clinical guidelines assistant, in beta with EASL",
    body: "Against 87 to 92% for basic RAG on the same 30 guidelines and 80 to 83% for frontier models without them. Same strict LLM judge for every system.",
    context: "Digital-Dandelion",
  },
  {
    metric: "−40%",
    label: "p95 latency on a 192-question benchmark",
    title: "Faster answers, same accuracy",
    body: "p95 went from 125 s to 75 s and cost per answer fell 20% with no accuracy loss. The savings went into machine-checked citation links, keeping cost near $0.03 per answer.",
    context: "Digital-Dandelion",
  },
  {
    metric: "89% to 95%",
    label: "classification accuracy",
    title: "Scoring 30,000+ dental websites",
    body: "EfficientNet classifier on GCP, improved with targeted augmentation and an architecture change.",
    context: "Digital-Dandelion · 2024 to 2025",
  },
];
