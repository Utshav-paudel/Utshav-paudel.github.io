# Kickoff: clinical-rag-eval

From: manager · To: builder, utshav

The spec is in `projects/clinical-rag-eval/SPEC.md`, and the prompt to start the Builder session is in `projects/clinical-rag-eval/BUILDER_PROMPT.md`.

The two things that decide whether this project is worth showing:

1. The eval set is checked by a human, and the test split stays frozen.
2. The judge's agreement with human grades is measured and reported.

A system that loses to the baseline on some metric is fine to publish. Numbers that can't be trusted are not.

Needs: utshav - which account will the Builder run on (see the spec's work account warning)?
