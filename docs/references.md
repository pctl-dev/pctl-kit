# References

Sources that shaped pctl-kit. Citation does not imply endorsement by the authors.

- International Software Testing Qualifications Board (ISTQB). *Certified Tester Specialist Level:
  Testing with Generative AI (CT-GenAI) Syllabus*, v1.1, 2026. Authors: Abbas Ahmad, Gualtiero
  Bazzana, Alessandro Collino, Olivier Denoo, Bruno Legeard. Brazilian Portuguese edition by BSTQB:
  https://bstqb.qa/files/syllabus_ct-genai_1.1br.pdf. Relevant sections: 2.1.1 (prompt structure),
  2.1.2 (prompting techniques), 2.3 (evaluating output), 3.1 (hallucinations, reasoning errors,
  biases), 3.2 (privacy and security), 5.1.1 (shadow AI), 5.2.2 (prompt libraries in teams).
  ISTQB is a registered trademark of the International Software Testing Qualifications Board.
- Schulhoff, S. et al. *The Prompt Report: A Systematic Survey of Prompting Techniques*.
  arXiv:2406.06608, 2024.
- AGENTS.md, an open format for guiding coding agents: https://agents.md
- Anthropic. *Effective context engineering for AI agents*, 2025.
  https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- Anthropic. *Effective harnesses for long-running agents*, 2025.
  https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- OpenAI. *Harness engineering*, February 2026. [SOURCE REQUIRED: confirm URL]
- Nygard, M. *Documenting Architecture Decisions*, 2011.
  https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- BMAD Method (two-stage setup, separated communication and document output languages, shared vs.
  personal configuration layering): https://bmad-method.org
- GitHub Spec Kit (`specify` CLI setup and agent integration flags):
  https://github.com/github/spec-kit
- OpenSpec (centralized configuration rules for multilingual docs vs. English code):
  https://openspec.dev

## Verified loop, updates and security (read for the 2026-12-17 design)

- Thoughtworks Technology Radar. Spec-driven development:
  https://www.thoughtworks.com/radar/techniques/spec-driven-development. GitHub Spec Kit:
  https://www.thoughtworks.com/radar/languages-and-frameworks/github-spec-kit. Ralph loop:
  https://www.thoughtworks.com/radar/techniques/ralph-loop
- Abdo, R. F.; Brom, P. C. *A Gated Spec-Driven Workflow*. arXiv:2611.05094, 2026.
- Elyasaf, A.; Farchi, E.; Ziskind, R. *The Paradigm Mismatch in AI Programming*. arXiv:2612.00410,
  2026.
- Bhati, H. *Beyond Code Generation*. arXiv:2609.04681, 2026.
- de Macedo, S. O. *From Prompt to Process*. arXiv:2606.04967, 2026.
- Red Hat. *Eval-driven development*, 2026:
  https://developers.redhat.com/articles/2026/03/23/eval-driven-development-build-evaluate-ai-agents
- BMAD Method. Autonomous loop contract:
  https://docs.bmad-method.org/reference/autonomous-loop-contract/
- Akita, F. *ai-jail*, 2026:
  https://akitaonrails.com/en/2026/03/01/ai-jail-sandbox-for-ai-agents-from-shell-script-to-real-tool/.
  *ai-memory*: https://github.com/akitaonrails/ai-memory
- Pocock, M. *skills*: https://github.com/mattpocock/skills
- Copier. Updating a project: https://copier.readthedocs.io/en/latest/updating/
- Claude Code. Headless mode: https://code.claude.com/docs/en/headless
- Antigravity CLI. Headless mode: https://antigravity.google/docs/cli/headless
- OpenAI Codex. Non-interactive mode: https://developers.openai.com/codex/noninteractive
- NIST. Post-quantum cryptography standardization:
  https://csrc.nist.gov/projects/post-quantum-cryptography/post_quantum_cryptography_standardization

## Updates and session notices (read 2026-12-24)

- Claude Code. Hooks reference: https://code.claude.com/docs/en/hooks
- Google Antigravity. Hooks: https://antigravity.google/docs/hooks
- npm CLI v11. `npm exec`: https://docs.npmjs.com/cli/v11/commands/npm-exec
- npm. Public registry API: https://github.com/npm/registry/blob/main/docs/REGISTRY-API.md

## Security and cryptography (publication pages read 2026-12-24; full texts still to read)

- NIST IR 8547. *Transition to Post-Quantum Cryptography Standards*, final, October 2026:
  https://csrc.nist.gov/pubs/ir/8547/final
- OWASP. *Top 10 for Agentic Applications 2026*, ASI01:
  https://genai.owasp.org/agentic-applications-2026/asi01-agent-goal-hijack/

## Quality strategy (read 2026-12-24)

- ISTQB. *Certified Tester Foundation Level Syllabus*, v4.0.1, 2024, sections 1.3, 1.5.3, 2.2.1, 2.2.2 and
  4.3.3: https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf
- Böckeler, B. *Harness engineering for coding agent users*, 2026 (guides and sensors):
  https://www.martinfowler.com/articles/harness-engineering.html
- Node.js 22. Command-line options (test coverage limits):
  https://nodejs.org/docs/latest-v22.x/api/cli.html

## Agent loops and isolation (read 2026-12-18 and 2026-12-19)

- Huntley, G. *Ralph*: https://ghuntley.com/ralph/. Playbook:
  https://github.com/ghuntley/how-to-ralph-wiggum
- BMAD. *bmad-loop*: https://github.com/bmad-code-org/bmad-loop
- Cowe, L. *bmalph*: https://github.com/LarsCowe/bmalph
- Claude Code. Permission modes: https://code.claude.com/docs/en/permission-modes
- Claude Code. Sandboxing: https://code.claude.com/docs/en/sandboxing. Sandbox environments:
  https://code.claude.com/docs/en/sandbox-environments
- Claude Code and Antigravity CLI headless pages: listed above, read again on 2026-12-18.
- Antigravity CLI. Sandbox: https://antigravity.google/docs/cli/sandbox
- Cherry, C. *How Boris Uses Claude Code*, fan-made collection of public statements by Boris Cherny, Thariq Shihipar,
  Cat Wu and others: https://howborisusesclaudecode.com/ (read 2027-01-01; T-0029, ADR 0014)
- OpenAI Codex. Windows sandbox: https://learn.chatgpt.com/docs/windows/windows-sandbox.md

## Release and repository practice (read 2026-12-17)

- npm. Trusted publishing for npm packages: https://docs.npmjs.com/trusted-publishers. Generating
  provenance statements: https://docs.npmjs.com/generating-provenance-statements. `npm trust`:
  https://docs.npmjs.com/cli/v12/commands/npm-trust
- Keep a Changelog 1.1.0: https://keepachangelog.com/en/1.1.0/
- GitHub Docs. Adding a security policy to your repository:
  https://docs.github.com/en/code-security/getting-started/adding-a-security-policy-to-your-repository.
  Configuring private vulnerability reporting:
  https://docs.github.com/en/code-security/security-advisories/working-with-repository-security-advisories/configuring-private-vulnerability-reporting-for-a-repository
- GitHub Docs. Available rules for rulesets:
  https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets.
  About code owners:
  https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners

## Agent configuration (read 2026-12-17)

- Claude Code. Configure permissions: https://code.claude.com/docs/en/permissions. Settings:
  https://code.claude.com/docs/en/settings (T-0010)
- Antigravity. Rules: https://antigravity.google/docs/rules (T-0009, ADR 0008)
- Gemini CLI. GEMINI.md files: https://geminicli.com/docs/cli/gemini-md/ (ADR 0008)
