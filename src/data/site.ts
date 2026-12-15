export const site = {
  name: "Utshav Paudel",
  handle: "utshav",
  title: "Utshav Paudel · Clinical & Healthcare AI Engineer",
  description:
    "AI Engineer specializing in production LLM systems for clinical and healthcare use cases. Notebook, blog, and projects.",
  url: "https://utshavpaudel.com.np",
  location: "Kathmandu, Nepal",
  role: "AI Engineer at MedForce AI",
  /** Short headline used on the homepage hero and CV. */
  headline:
    "AI Engineer specializing in production LLM systems for clinical and healthcare use cases.",
  /** Even shorter framing for one-line meta contexts. */
  specialty: "Clinical & Healthcare AI",
  /** One-line status shown above the homepage headline. Says what you do. */
  status: "clinical LLM evaluation and RAG",
  email: "utshav.paudel466@gmail.com",
  github: "Utshav-paudel",
  linkedin: "utshav-paudel",
  huggingface: "Utshav",
  /**
   * Profile photo. This is the single source: the homepage, the about page and
   * the social preview all read it. Any aspect ratio works, the frame crops it
   * to a square (see src/components/Avatar.astro).
   */
  avatarUrl: "/avatar.jpg",
  /** Alt text for the photo. Describe the picture if it shows more than a portrait. */
  avatarAlt: "Photo of Utshav Paudel",
  /**
   * Which part of the photo stays in view when it is cropped to a square, as a
   * CSS object-position value ("x y"). "50% 30%" suits most portraits. If the
   * face is off to one side, move x toward it, for example "75% 40%".
   */
  avatarPosition: "50% 30%",
  bio: "AI Engineer building production LLM systems for clinical workflows. Currently at MedForce AI, working on an NHS pilot for clinical automation: agent architecture, clinical RAG, and domain-tuned models for hepatology. Focused on evaluation and reliability of medical AI. Previously built clinical RAG and computer-vision systems at Digital-Dandelion (London) and worked on Nepali-language NLP at Omdena. Based in Kathmandu.",

  /**
   * Cloudflare Web Analytics beacon token.
   * Get one at: https://dash.cloudflare.com/?to=/:account/web-analytics
   * Add a site → Manual setup → copy the value of `data-cf-beacon` (a 32-char hex token).
   * Paste it here. Leave empty string to disable analytics.
   */
  cloudflareAnalyticsToken: "adf091c437fa4f0cb502e982c5bf5d36",
};

/**
 * Primary navigation, in order. The site name in the toolbar links home.
 * Hrefs end in a slash so they match the built URLs and skip a redirect.
 * The toolbar and footer hide /work/ and /blog/ until something is published.
 */
export const nav = [
  { href: "/", label: "Home" },
  { href: "/projects/", label: "Projects" },
  { href: "/work/", label: "Work" },
  { href: "/blog/", label: "Blog" },
  { href: "/about/", label: "About" },
  { href: "/cv/", label: "CV" },
];
