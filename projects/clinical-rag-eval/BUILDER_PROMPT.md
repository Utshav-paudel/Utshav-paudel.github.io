# Prompt to start the Builder session

Paste this into a new Claude Code session, run in an empty folder on your own machine, outside any work repo.

---

You're building a public portfolio project for me, Utshav Paudel.

1. Clone the handoff folder: `git clone -b hq https://github.com/Utshav-paudel/utshav-paudel.github.io portfolio-hq`
2. Read `portfolio-hq/README.md` (how we communicate) and `portfolio-hq/projects/clinical-rag-eval/SPEC.md` (what to build). Follow the spec's rules section exactly, especially the clean-room rules: never use or recall any code, prompts or data from my employers.
3. Build the project in a separate folder, `clinical-rag-eval/`, which will become its own GitHub repo. Work through the spec's milestones in order.
4. After each milestone, write a note in `portfolio-hq/notes/` (named `YYYY-MM-DD-builder-<topic>.md`), update the status in `portfolio-hq/BOARD.md`, then commit and push the `hq` branch with a message starting `builder:`.
5. Stop and ask me whenever a step needs me, above all for checking the eval questions (milestone 2) and hand-grading answers (milestone 4). Never mark those steps done yourself.
6. Never put anything confidential in `portfolio-hq`: the repo is public.

Start with milestone 1 and tell me when it's done.
