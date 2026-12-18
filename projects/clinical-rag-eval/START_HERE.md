# Start here: clinical-rag-eval

Paste everything below the line into a new AI coding session. Run it in an empty folder, outside any work repo. The full spec is included, so the session doesn't need anything else to begin.

---

You're building a public portfolio project for me, Utshav Paudel.

1. Clone the handoff folder: `git clone -b hq https://github.com/Utshav-paudel/utshav-paudel.github.io portfolio-hq`
2. Read `portfolio-hq/README.md` (how we communicate) and `portfolio-hq/projects/clinical-rag-eval/SPEC.md` (what to build). Follow the spec's rules section exactly, especially the clean-room rules: never use or recall any code, prompts or data from my employers.
3. Build the project in a separate folder, `clinical-rag-eval/`, which will become its own GitHub repo. Work through the spec's milestones in order.
4. After each milestone, write a note in `portfolio-hq/notes/` (named `YYYY-MM-DD-builder-<topic>.md`), update the status in `portfolio-hq/BOARD.md`, then commit and push the `hq` branch with a message starting `builder:`.
5. Stop and ask me whenever a step needs me, above all for checking the eval questions (milestone 2) and hand-grading answers (milestone 4). Never mark those steps done yourself.
6. Never put anything confidential in `portfolio-hq`: the repo is public.

Start with milestone 1 and tell me when it's done.

The full spec follows. If it differs from `portfolio-hq/projects/clinical-rag-eval/SPEC.md` after you clone, the file in `portfolio-hq` is the newer one.

## Spec: clinical-rag-eval

Status: building on Utshav's work account · Owner: Builder · Spec owner: Manager · Written 2026-12-18

### What this project is for

Your strongest work (the 97.8% hybrid RAG, the EASL guideline RAG) can't be shown, so this repo shows the same skill in public: **build a clinical RAG system on public guidelines, and measure it so well that a sceptical engineer believes the numbers.**

The evaluation is the product, not the chatbot. A hiring manager should get three things from the README in 60 seconds:

1. a results table comparing a naive baseline with better systems, with sample sizes and confidence intervals
2. evidence the numbers are honest: a frozen test set, judge-vs-human agreement, failure cases, limitations
3. one command that reproduces it all

It also doubles as a live demo for the "clinical LLM evaluation audit" consulting offer.

### Rules before any code (read these first)

**Clean room.** This must be new work, unrelated to MedForce or Digital-Dandelion property.

- Don't open, paste from, or ask the AI assistant to recall any MedForce or Digital-Dandelion code, prompts, configs, eval questions or documents. Don't run the Builder session inside a work repo.
- Don't use the EASL guidelines (they were the corpus at Digital-Dandelion). Use the WHO corpus below.
- Write every eval question fresh from the public PDFs.

**Account.** Utshav chose to build this on his work account (decided 2026-12-18). Keep the repo under his personal GitHub, build it outside work hours, and keep it fully separate from any work repo.

**A Max plan doesn't pay for API calls.** A subscription plan covers the chat and coding apps; this repo's own code, when it calls an LLM, needs separate API credit or a local model. That's why the default setup below runs free on local models, with API models as an option.

**Honesty rules.**

- Tune only on the dev split. Run the test split only when a system is finished, and report every test run you make.
- If the advanced system doesn't beat the baseline on some metric, say so in the README.
- Never claim this reproduces or relates to MedForce numbers.

### Corpus

Start with one guideline, then add a second:

1. WHO, *Guidelines for the prevention, diagnosis, care and treatment for people with chronic hepatitis B infection* (March 2024)
2. WHO's current hepatitis C guidance (choose the latest consolidated guideline in WHO IRIS)

Find both in WHO IRIS (iris.who.int). For each document record in `corpus/manifest.yaml`: title, year, the exact download URL, licence, page count, and sha256 of the PDF.

- **Check each licence on its title page.** WHO guidelines are usually CC BY-NC-SA 3.0 IGO. If so, the question set quotes and adapts the text, so publish `data/` under the same licence and the code under MIT. Put both in the README.
- **Never commit the PDFs.** `make corpus` downloads them and checks the sha256.
- Parse with page numbers kept (PyMuPDF). Each chunk stores `doc_id`, `page`, `section_heading` and its text. Tables matter in clinical guidelines (thresholds, dosing), so test that table text survives parsing.

### The eval set

80 questions: 30 in `dev`, 50 in `test`. The test file is frozen once it's written: store its sha256 in the README, and have CI fail if it changes.

| Type | Share | Example shape | What it tests |
| --- | --- | --- | --- |
| Single fact | 25% | "What is the recommended first-line drug for X?" | Basic retrieval |
| Threshold or number | 20% | "Above what HBV DNA level is treatment recommended when …?" | Exact values, often in tables |
| Multi-hop | 20% | Needs two sections or two recommendations combined | Where naive RAG fails |
| Recommendation strength | 10% | "Is this a strong or conditional recommendation, and how certain is the evidence?" | Precise grounding |
| Population-specific | 10% | Pregnancy, children, coinfection | Retrieving the right exception |
| Unanswerable | 15% | Plausible question the guideline doesn't answer | Abstaining instead of inventing |

Each line of `data/questions.{dev,test}.jsonl`:

```json
{
  "id": "hbv-017",
  "split": "test",
  "type": "threshold",
  "question": "...",
  "gold_answer": "...",
  "required_facts": ["fact 1 the answer must state", "fact 2"],
  "gold_sources": [{"doc_id": "who-hbv-2024", "page": 87}],
  "answerable": true,
  "difficulty": "hard",
  "notes": "Table 6.2; easy to confuse with the HBeAg-positive row"
}
```

How to write it:

1. The AI assistant drafts candidate questions from page ranges, 3 to 5 per section, each with a page citation.
2. **Utshav checks every question against its page** and fixes or deletes it. Expect to drop about a third. Budget roughly 3 hours. This step is what makes the set credible, so don't skip it.
3. Write the questions before building any advanced system, and without looking at retrieval output, so the set isn't shaped to suit your own pipeline.
4. Record in `data/README.md` how the set was made, who checked it, and its known weaknesses (one author, not a clinician).

### Systems to compare

All systems share one interface: `answer(question) -> {answer, citations[{doc_id, page}], route, retrieved[], usage, latency_ms}`. They must answer "The guideline does not address this" when the context doesn't support an answer.

| ID | System | Purpose |
| --- | --- | --- |
| `B0` | Naive: 512-token fixed chunks, dense top-5, one prompt | The baseline everyone builds first |
| `B1` | BM25 only, top-5 | Shows what lexical search alone gets |
| `S1` | Hybrid: BM25 + dense with reciprocal rank fusion, then a cross-encoder reranker; section-aware chunks | The solid production default |
| `S2` | Router: a small classifier sends simple questions to `S1` and complex ones to a multi-hop route (break the question into sub-questions, retrieve for each, then answer with page-level context) | The "advanced RAG" story |

Optional, only if time allows: `S2` with prompt caching, to show the cost and latency effect.

Default models (all free, local, pinned in `configs/*.yaml`):

- Embeddings: `BAAI/bge-small-en-v1.5`
- Reranker: `BAAI/bge-reranker-base`
- Generator: a 7B to 8B instruct model through Ollama, with the exact tag pinned
- Optional hosted API generator behind the same interface, switched on by config and an env var. Never require it.

Temperature 0, fixed seeds, and every response cached to `runs/<run_id>/responses.jsonl` so you never pay twice for the same call.

### Metrics

| Metric | How it's measured |
| --- | --- |
| Retrieval recall@5 | Share of answerable questions with at least one gold page in the top 5 |
| MRR@10 | Mean reciprocal rank of the first gold page |
| Answer correctness | Judge checks each `required_fact` against the answer; correct = all present and none contradicted |
| Citation precision | Share of cited pages that actually support the claim they're attached to |
| Hallucination rate | Share of answers with at least one claim that the retrieved context doesn't support |
| Abstention | On unanswerable questions: share correctly refused. On answerable ones: share wrongly refused |
| p50 / p95 latency | Wall clock per question on stated hardware |
| Cost per query | Tokens in and out × the listed price for API models; for local models, tokens and time only |

**Judge credibility (the part most RAG repos skip):**

- The judge prompt grades each required fact separately and returns JSON. The prompt lives in the repo.
- Utshav hand-grades 40 answers (spread across systems and question types) without seeing the judge's verdicts.
- Report agreement between judge and human (percent agreement and Cohen's kappa). If kappa is below 0.6, fix the judge before publishing any numbers.

**Statistics:** 50 test questions is a small sample, so every rate gets a bootstrap 95% confidence interval. Compare systems with a paired test (McNemar on correctness). Never write "S2 is better" when the intervals overlap heavily; say "no significant difference at n=50".

### Repo layout

```
clinical-rag-eval/
  README.md            results first, then how to reproduce, then design
  LICENSE              MIT (code)  ·  data/LICENSE (match the WHO licence)
  Makefile             corpus, index, eval, report, test
  pyproject.toml       uv or pip; Python 3.11
  configs/             b0.yaml b1.yaml s1.yaml s2.yaml judge.yaml
  corpus/manifest.yaml
  data/                questions.dev.jsonl  questions.test.jsonl  human_grades.jsonl  README.md
  src/cre/
    ingest.py          download, verify sha256, parse to pages, chunk
    index.py           BM25 + dense indexes
    systems/           b0.py b1.py s1.py s2.py router.py
    llm.py             one client interface: ollama | api, response cache
    judge.py
    metrics.py         retrieval, correctness, citations, abstention, bootstrap CIs
    report.py          writes results/latest.md and results/latest.json
  runs/                gitignored, apart from the published run folders
  results/             latest.json, latest.md, failures.md
  app/                 Gradio demo for the Hugging Face Space
  tests/
  .github/workflows/ci.yml
```

Commands that must work on a fresh clone:

```
make corpus                    # download + verify
make index
make eval SYSTEM=s1 SPLIT=dev
make eval SYSTEM=all SPLIT=test
make report                    # results/latest.md from the newest runs
make test
```

Each run writes `runs/<date>-<system>-<split>-<gitsha>/` with the config, model tags, metrics and every response. Results are only valid from a clean git tree.

### CI

GitHub Actions on every push, with no network or model downloads:

- `ruff` and `pytest`
- unit tests for chunking (page numbers kept), citation parsing, every metric (including a hand-checked bootstrap example) and router labels
- a smoke eval on 5 dev questions using recorded responses in `tests/fixtures/`
- a check that `questions.test.jsonl` still matches its published sha256

Show only the badge GitHub Actions creates. No hand-made coverage badges.

### README shape

1. One sentence on what this is, then the results table: rows are systems; columns are correctness, citation precision, hallucination rate, abstention, recall@5, p95 latency and tokens per query. Each rate shows its 95% CI, and n is stated.
2. One chart, correctness vs p95 latency per system.
3. "How the numbers were made": corpus, eval set, judge, human agreement, statistics, plus a link to `data/README.md`.
4. Five failure cases with the question, what went wrong and why (`results/failures.md` has more).
5. Limitations: one guideline family, 50 test questions, a non-clinician author, a local 7B generator.
6. Reproduce: the `make` commands and the hardware used.
7. Design: an architecture diagram and a paragraph per system.

### Demo

A Hugging Face Space running `app/` with the local or a hosted small model. It shows the answer, its citations as page numbers, which route the router chose, and the retrieved passages. If hosting is a hassle, record a 2-minute video instead: one good answer, one abstention, one failure.

### Milestones

| # | Milestone | Done when | Rough time |
| --- | --- | --- | --- |
| 1 | Scaffold + corpus | `make corpus` and `make index` work; parsing tests pass | 2 h |
| 2 | Eval set | 80 questions, every one checked by Utshav; test file frozen and hashed | 4 to 5 h (3 of them Utshav's) |
| 3 | Baselines | `B0` and `B1` run on dev and the metrics are computed | 2 h |
| 4 | Judge + human grades | 40 human grades done, kappa reported | 2 h |
| 5 | `S1` and `S2` | Both run on dev; tuned on dev only | 4 h |
| 6 | Test run + report | All systems on test once; README results, chart and failures | 2 h |
| 7 | CI + demo | Green CI badge; Space or video linked | 2 h |

After each milestone the Builder writes a note in `notes/` and updates `BOARD.md`. After milestone 6 it also updates `projects/clinical-rag-eval/RESULTS.md`.

### What the Manager does with it

Once the results are public, the Manager will:

- add a `clinical-rag-eval` card and a `/projects/clinical-rag-eval/` page to the site, written only from the public repo
- draft the blog post "Your RAG is probably worse than you think", using this repo's numbers
- update the CV's Projects section and the GitHub pins list

