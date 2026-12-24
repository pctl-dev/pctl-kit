# 0012: The kit keeps itself current from trusted sources, and a person merges

Status: Proposed
Date: 2026-12-24

## Context

Security, cryptography and agent tooling change faster than this repository is read. The maintainer wants
PCTL to follow those changes by itself, using only sources that can be trusted. Two facts from 2026-12-24
show the need:

- The design of 2026-12-17 asks whether NIST IR 8547 (post-quantum transition) is a draft or final. It is
  final, published in October 2026: <https://csrc.nist.gov/pubs/ir/8547/final>. Nothing told us.
- The OWASP Top 10 for Agentic Applications 2026 (<https://genai.owasp.org/>) covers the risks of the
  loop, among them goal hijack (ASI01) and agentic supply chain (ASI04). The design does not cite it.

Reading the web to change the rules agents follow is itself one of those risks: a page can carry
instructions, and a wrong "trend" would reach every repository that updates.

## Options considered

1. A person follows the news: what happens today, and what missed IR 8547.
2. An agent searches the web and updates the rules by itself: fast, but open to injected instructions and
   to weak sources, and nobody answers for the change.
3. A script notices that a listed source changed; an agent reads it and proposes; a person decides.

## Decision

Option 3.

**Sources.** `docs/sources.json` lists each source with address, tier, date read, content hash and the files
that depend on it.

| Tier | What | May justify a change |
| --- | --- | --- |
| 1 | the body that owns the subject: NIST, IETF, OWASP, ISTQB; a tool's own documentation, about that tool | yes |
| 2 | peer-reviewed papers; named authors with a described method | yes, with a second source or an experiment here |
| 3 | news, blogs, social networks, search results, preprints, AI summaries | no; may only open a question |

A claim is written only after the source itself was read, with address and date. What cannot be confirmed
stays `[SOURCE REQUIRED]`. Only a person adds a source to the list or changes its tier.

**Cycle.**

1. *Notice:* a weekly workflow, without a model and without secrets, compares the listed pages with their
   hashes and opens an issue naming what changed and which files depend on it. Sources not read for six
   months are listed too.
2. *Understand:* an agent session reads the change as untrusted data and writes a card, or an ADR when a
   decision changes, with the quotation, the date and the affected files.
3. *Prove:* the change passes the gate of ADR 0011 and, when it alters what agents are told, the evaluation
   of the design, section 8.
4. *Decide:* a person merges. Installed repositories receive it with `pctl update`, also by choice.

**Limits.** The cycle never merges, never publishes, and never changes its own source list, the quality gate,
the ruleset or the workflows. One change per pull request.

## Consequences

- PCTL evolves on its own up to the pull request. Autonomy grows with evidence: a class of change may need
  less review only through a new ADR, based on the results of the evaluation.
- Pages that change for reasons of layout cause false notices; the list may name a part of the page.
- A trend with only tier 3 sources waits. Being late is preferred to being wrong.
- Terms without an established meaning ("post-agentic cryptography", for example) are not adopted; the
  dated and standardized risk is the post-quantum one (ADR 0006).
