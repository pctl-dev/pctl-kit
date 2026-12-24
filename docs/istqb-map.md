# PCTL and the ISTQB syllabi

PCTL takes its test process from two ISTQB syllabi: Certified Tester Foundation Level (CTFL v4.0.1) and
Testing with Generative AI (CT-GenAI v1.1). This page says, section by section, what in the kit answers to
each one and what is missing. PCTL has no accreditation or endorsement from ISTQB; the summaries are ours.
Editions and links: [references.md](references.md).

State: **works** (with a check that anyone can run, named in the row; "here" means only in this repository),
**partial**, **planned** (only a card or an accepted ADR), **missing** (nobody is working on it).

## CTFL v4.0.1

| Section | What it asks for | In PCTL | State |
| --- | --- | --- | --- |
| 1.3 Testing principles | tests show defects, not their absence; defects cluster; tests wear out | ADR 0011; coverage minimum in CI; mutation testing measured once, on a local copy (T-0021) | partial |
| 1.4.4 Traceability | from requirement to test, result and defect | criteria in the task card; nothing links a criterion to its test | partial |
| 1.5.3 Independence | someone other than the author tests | `qa-reviewer` in another session (ADR 0011) | partial: the installed one cannot run tests (T-0026) |
| 2.2.1, 2.2.2 Levels and types | choose levels and types on purpose | table in ADR 0011 | partial |
| 2.1.6 Retrospectives | keep what worked, fix what did not, follow up | `retrospective` skill, called by hand and without follow-up | partial (T-0028) |
| 2.2.3 Confirmation and regression | prove the fix, then prove nothing else broke | nine CI combinations run every test; "a failing test first" is a written rule (ADR 0011) that nothing checks, and is not in the templates | partial (T-0027) |
| 3.1 Static testing | find defects without running | `npm run lint`, `doctor` and CodeQL on each pull request; no rule for reviewing requirements | works here, for code |
| 3.2 Reviews | scope, exit criteria, recorded anomalies, follow-up, small pieces | `qa-reviewer` has an order, an output and a verdict; no scope, exit criteria or follow-up | partial (T-0026) |
| 4.2, 4.3 Test techniques | partitions, boundaries, decisions, states, branches | asked for by ADR 0011 for risky cards; the template does not mention them | partial (T-0027) |
| 4.4 Experience-based | fault attacks, exploratory sessions, checklists kept short and updated from defects | abuse tests (T-0024); a fixed checklist in `qa-reviewer` | planned |
| 5.1.3 Entry and exit criteria | when to start and when it is done | "Done means" in `AGENTS.md`; no entry criteria | partial (T-0027) |
| 5.2 Risk | likelihood and impact decide how much to test | risk classes designed for the loop (0.3); not in the card | planned (T-0027) |
| 5.3 Monitoring and metrics | measure progress, quality and tests | coverage and mutation score here; nothing for installed projects | partial |
| 5.4 Configuration management | identify and version what is tested and the tests | Git; lockfiles; actions pinned by SHA; no record of the installed version of the harness until T-0014 | partial (T-0014) |
| 5.5 Defect management | a report that can be reproduced, severity, state until closed | `bug_report.md` here; the kit installs nothing | partial (T-0027) |
| 6.2 Automation: benefits and risks | do not rely on the tool too much | a person merges by rule (ADR 0011), but the ruleset asks for no approval while there is one maintainer | partial |

## CT-GenAI v1.1

| Section | What it asks for | In PCTL | State |
| --- | --- | --- | --- |
| 2.1.1 Prompt structure | role, context, instruction, input, constraints, output | Persona, Context, Task, Limits; `test/templates.test.mjs` checks them in both locales | works |
| 2.1.2 Techniques | chained steps with a check on each; examples; prompts that improve prompts | one card at a time, steps verified; few examples in the skills; `retrospective` proposes changes to the rules | partial |
| 2.3.1 Metrics | accuracy, precision, recall and others, on enough data to mean something | none for our own agents | planned (T-0026) |
| 2.3.2 Refining prompts | compare versions with fixed metrics (A/B), analyse the errors | none: skills change by opinion | planned (T-0026) |
| 3.1.1 to 3.1.3 Hallucination, reasoning, bias | check against sources, run the output, compare models | "never present a guess as a fact"; "Invention" in `qa-reviewer` | partial |
| 3.1.4 Non-determinism | expect variation; automate the verification | gate run by `pctl` in the loop (ADR 0004) | planned |
| 3.2 Privacy and security | minimum data, secrets out, hostile input | `.gitignore` and permission checks, security guide; T-0024, T-0025 | partial |
| 3.3 Energy and CO2 | know that each use has an environmental impact | nothing on energy; the budget per card of the loop limits use, not impact | missing |
| 4.1.3 Agents and orchestration | verify agents automatically; a person on critical tasks | ADR 0004, ADR 0009 | planned |
| 5.1.1 Shadow AI | avoid the risks of AI tools nobody approved: data, compliance, intellectual property | rule on dependencies, MCP servers and skills | partial |
| 5.2.2 Shared prompt library | the team shares prompt patterns and lessons | shared in `.agents/`, checked by `sync --verify`; lessons have no process (T-0028) | partial |

## How this page is kept

- A row changes to **works** only with a check that anyone can run, named in the row.
- When a new edition of a syllabus comes out, this page is reviewed. T-0023 will open the notice.
- Not read yet, so not claimed: CT-TAE, CT-AI and CT-SEC.
