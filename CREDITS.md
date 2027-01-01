# Credits

Two different debts, kept apart: the people who built `pctl-kit`, and the people and projects whose
ideas it adopted. The full bibliography is in [docs/references.md](docs/references.md). Citation
does not imply endorsement by the authors.

## Contributors

| Who | What |
| --- | ---- |
| [@Alzarus](https://github.com/Alzarus) | Creator and maintainer: design, code, templates, documentation |

Parts of the code and documentation were drafted with AI coding agents (Claude Code), working
inside this repository's own harness, and reviewed by the maintainer before merging.

Contributions of code, documentation, translations and stack packs are listed here. Add yourself in
your pull request.

## Ideas we adopted

| Source | What PCTL took from it | Where |
| ------ | ---------------------- | ----- |
| [AGENTS.md](https://agents.md) | One instruction file shared by every coding agent | `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` |
| Michael Nygard, [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) | Architecture decision records | `docs/adr/` |
| Anthropic, [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) and [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | A short map instead of a long manual; progress kept on disk across context resets | `AGENTS.md`, `PROGRESS.md` |
| [BMAD Method](https://bmad-method.org) and its [autonomous loop contract](https://docs.bmad-method.org/reference/autonomous-loop-contract/) | Two-stage setup; separate languages for conversation and documents; shared and personal configuration layers; orchestrator and worker contract; task status kept in files | `pctl.json`, `pctl.local.json`, ADR 0004 |
| [GitHub Spec Kit](https://github.com/github/spec-kit) | A setup CLI with per-agent integration flags | `pctl init --agents` |
| [OpenSpec](https://openspec.dev) | Configuration rules for documentation in the project's language and code in English | `language.docs`, `language.code` |
| Geoffrey Huntley, [Ralph loop](https://ghuntley.com/ralph/) (also described by the [Thoughtworks Technology Radar](https://www.thoughtworks.com/radar/techniques/ralph-loop)) | A fresh agent context per iteration, with state on disk | ADR 0004 |
| Fabio Akita, [ai-jail](https://akitaonrails.com/en/2026/03/01/ai-jail-sandbox-for-ai-agents-from-shell-script-to-real-tool/) and [ai-memory](https://github.com/akitaonrails/ai-memory) | A sandbox outside the agent; a single-writer lease and provenance labels for inputs; a checksum-verified installer | ADR 0004, ADR 0005 |
| Matt Pocock, [skills](https://github.com/mattpocock/skills) | Interviewing the user until every open decision is resolved before planning; asking the agent to prove that its work runs | `new-task` skill (0.3) |
| Boris Cherny, Thariq Shihipar and the Claude Code team, collected by Carolina Cherry in [How Boris Uses Claude Code](https://howborisusesclaudecode.com/) | Giving the agent a way to prove its work; pull requests that carry evidence; fixing the class of problem in code; asking first what would change the design | `verify-change`, `new-task`, `retrospective`, ADR 0014 |
| [Copier](https://copier.readthedocs.io/en/latest/updating/) | Updating a generated project from a recorded template version | ADR 0003 |
| Thoughtworks Technology Radar, [Spec-driven development](https://www.thoughtworks.com/radar/techniques/spec-driven-development) and [GitHub Spec Kit](https://www.thoughtworks.com/radar/languages-and-frameworks/github-spec-kit) | The warning that long handcrafted specs cause context rot; keeping cards short | Task card template, spec section 1.2 |
| R. F. Abdo and P. C. Brom, *A Gated Spec-Driven Workflow*, arXiv:2611.05094 | Checks run by tooling, with hashes and stops the model cannot override; review prompts built by tooling | ADR 0004 |
| A. Elyasaf, E. Farchi and R. Ziskind, *The Paradigm Mismatch in AI Programming*, arXiv:2612.00410 | The agent declares the files it will touch before writing; small reviewable changes | ADR 0004 |
| H. Bhati, *Beyond Code Generation*, arXiv:2609.04681 | Autonomy by change class; hard limits on tokens and time; versioned harnesses | ADR 0004 |
| S. O. de Macedo, *From Prompt to Process*, arXiv:2606.04967 | Comparing SDD frameworks on process dimensions; the need to benchmark the whole process | Evaluation workstream |
| Red Hat, [Eval-driven development](https://developers.redhat.com/articles/2026/03/23/eval-driven-development-build-evaluate-ai-agents) | Scored evaluations and regression gates for non-deterministic systems | Evaluation workstream |
| ISTQB, Certified Tester Testing with Generative AI (CT-GenAI) v1.1 ([BSTQB edition](https://bstqb.qa/files/syllabus_ct-genai_1.1br.pdf)) | The six components of a structured prompt mapped onto Persona, Context, Task and Limits; evaluation metrics | `docs/vision.md` |

ISTQB is a registered trademark of the International Software Testing Qualifications Board.
