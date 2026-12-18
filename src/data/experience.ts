export type Experience = {
  role: string;
  company: string;
  /** Company website URL. If absent, the company name is plain text (no link). */
  companyUrl?: string;
  /** Domain, used to derive the company favicon when logoUrl is absent. */
  companyDomain?: string;
  /**
   * Manual logo URL override. Use this when the auto-derived favicon looks bad.
   * Right-click the company logo on LinkedIn → "Copy image URL".
   */
  logoUrl?: string;
  /** Tailwind class for the logo avatar background. Use 'bg-ink-900' for white-on-transparent logos. */
  logoBg?: string;
  location: string;
  start: string;
  end: string;
  bullets: string[];
  current?: boolean;
};

export const experience: Experience[] = [
  {
    role: "AI Engineer",
    company: "MedForce AI",
    companyUrl: "https://www.medforce-ai.com/",
    companyDomain: "medforce-ai.com",
    logoUrl:
      "https://images.squarespace-cdn.com/content/v1/67cec3f52544582e2396f8b7/c87ce46b-cde1-4445-aa7e-2a6ed647c5ed/medforce+ai+logo.png?format=1500w",
    location: "London, UK · Remote",
    start: "Jun 2025",
    end: "Present",
    current: true,
    bullets: [
      "Built and shipped a clinical guidelines assistant, in beta with EASL members on easl.eu since September 2026. It answers only from 30 EASL guidelines and links key statements to the guideline's own sentence and page, with every link machine-checked.",
      "Scored 97.6% (mean of 7 runs) on 100 EASL-written hepatology questions, against 87 to 92% for basic RAG over the same guidelines and 80 to 83% for GPT-5, Claude Opus 4.7 and Gemini 3.1 Pro without them. Same strict LLM judge for every system; p ≤ 0.0001 against each plain model.",
      "Built the evaluation harness: a 343-question benchmark (200 questions written by EASL), a strict rubric where a wrong dose, a dropped contraindication or an unsupported citation fails the answer, repeat runs, and significance tests corrected for multiple comparisons. 1 of 292 graded answers contained an unsupported claim.",
      "On a 192-question benchmark, cut p95 latency 40% (125 s to 75 s) and cost per answer 20% with no loss in accuracy, then spent the savings on machine-checked citation links, keeping cost near $0.03 per answer.",
      "Fine-tuned domain-specific LLMs (Mixtral 8x22B, Llama 3, Command R family) on curated hepatology cases for medical reasoning and structured documentation.",
      "Built a synthetic patient generator for a rare liver disease that keeps imaging, biopsy, labs, and clinical notes consistent across each patient's timeline; refined it over several review sessions with a hepatologist.",
    ],
  },
  {
    role: "AI Engineer",
    company: "Digital-Dandelion",
    companyUrl: "https://digital-dandelion.com/",
    companyDomain: "digital-dandelion.com",
    logoUrl: "https://digital-dandelion.com/img/digital-dandelion-logo.svg",
    logoBg: "bg-ink-900",
    location: "London, UK · Remote",
    start: "Feb 2024",
    end: "Jun 2025",
    bullets: [
      "Built a clinical RAG system over EASL liver-disease guidelines using a multi-route retrieval architecture: simple queries served by embedding-based retrieval, complex queries routed to page-indexed RAG. Reached 97% answer accuracy vs. 85% on a state-of-the-art baseline and cut end-to-end latency by 50%.",
      "Trained an EfficientNet image-classification system on GCP scoring 30,000+ dental websites for modernization; lifted accuracy from 89% to 95% via targeted data augmentation and an architecture switch from the prior baseline. Released the dental scraping and extraction datasets on Hugging Face.",
      "Built a multimodal ranking system for JLL evaluating hundreds of commercial real-estate offices via pairwise tournament comparisons across building exterior, interior, workspace, and floor-plan imagery to identify top performers.",
      "Fine-tuned an LLM on hundreds of past winning creative campaigns and creative-director rubrics for Page & Page (Novo Nordisk account); validated outputs on KPIs spanning relevance, creativity, and brand-fit.",
    ],
  },
  {
    role: "Junior Machine Learning Engineer",
    company: "Omdena",
    companyUrl: "https://www.omdena.com/",
    companyDomain: "omdena.com",
    logoUrl: "https://www.omdena.com/images/omdena.png",
    location: "New York, USA · Remote",
    start: "Jul 2023",
    end: "Sep 2023",
    bullets: [
      "Coordinated a 10 to 20 person distributed team across multiple timezones building scraping infrastructure that assembled a 46,000-article Nepali news corpus, the working dataset for the program's media-representation research.",
      "Built Nepali-language NLP models capturing local idioms to classify how women and marginalized groups are represented in Nepali news media.",
      "Designed a media-diversity scoring model with explicit progress metrics surfaced to research stakeholders.",
    ],
  },
];
