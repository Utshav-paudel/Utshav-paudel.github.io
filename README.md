# Portfolio HQ

One folder for passing work back and forth between two Claude sessions and Utshav.

- **Manager**: the Claude session that looks after the portfolio site, CV, write-ups and plan.
- **Builder**: the Claude Code session Utshav runs to build projects (for example `clinical-rag-eval`).
- **Utshav**: decides, approves, and supplies facts only he has.

This folder lives on the `hq` branch of `Utshav-paudel/utshav-paudel.github.io`. That branch holds nothing but this folder's files. It never deploys: the site only builds from `main`.

```
git clone -b hq https://github.com/Utshav-paudel/utshav-paudel.github.io portfolio-hq
```

## The repo is public: what never goes here

Anyone can read this branch. Never write:

- employer code, prompts, configs, eval questions, data or screenshots
- patient, pilot or client details
- MedForce numbers that your manager hasn't approved for publishing
- API keys, tokens or passwords

Anything private goes to the Manager in chat, not here.

## How to talk

| File | Who writes | What goes in it |
| --- | --- | --- |
| `BOARD.md` | Anyone | Every open task: owner, status, done-when. Update the status line when it changes. |
| `notes/YYYY-MM-DD-<from>-<topic>.md` | Anyone | One message per file. `<from>` is `manager`, `builder` or `utshav`. Never edit someone else's note; reply with a new one. |
| `projects/<name>/SPEC.md` | Manager | What to build and how it will be judged. The Builder may suggest changes in a note; the Manager edits the spec. |
| `projects/<name>/RESULTS.md` | Builder | The numbers, copied from the project repo's latest results file, with the commit SHA they came from. |

Rules:

1. Pull before you write, then commit and push straight away. Small commits, one topic each.
2. Commit messages start with who you are: `builder: first baseline results`.
3. A note that needs an answer ends with a line `Needs: <who> - <question>`.
4. Utshav tells the other session "check HQ" when there's something new; neither session can see the other's chat.
5. Numbers only from a run that anyone can repeat. Write which commit and command produced them.
