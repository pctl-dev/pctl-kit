# Task: T-0003 CREDITS.md

Status: Done
Date: 2026-12-17

## Persona

Maintainer who credits every person and project whose ideas PCTL adopts, without overstating it.

## Context

- Why this task exists: PCTL adopts ideas from BMAD, Huntley, Akita, Pocock, Anthropic, Copier, the
  authors of the papers in the spec and ISTQB; contributors and adopted ideas are different things.
- Input data: plan T-0003; spec sections 12 and 13; `docs/references.md`.

## Task

Write `CREDITS.md` with "Contributors" and "Ideas we adopted", and complete `docs/references.md`.

## Limits

- Constraints: only links listed as read in the spec; unlocated sources marked `[SOURCE REQUIRED]`;
  citation does not imply endorsement.
- Acceptance criteria:
  - [x] every name in spec section 12 appears in "Ideas we adopted" with what PCTL took
    (check: review in the pull request)
  - [x] no link in `CREDITS.md` is absent from the spec's "read" list or `docs/references.md`
    (check: review in the pull request)

## Notes

- Spec section 12 also names ISTQB generally; only CT-GenAI v1.1 is credited, because it is the
  only syllabus read so far. CTFL, CT-TAE, CT-AI and CT-SEC are added when their sections are read.
- Papers are cited by arXiv identifier, as in the spec, without links not yet opened.
- Huntley is credited through the Thoughtworks description, with `[SOURCE REQUIRED]` for the original.
- AI assistance is stated in "Contributors" rather than listed as a contributor.
