# ADR 0013: Links in .agents/ are never followed

Status: Accepted
Date: 2026-12-24

## Context

`sync` and `init` copy `.agents/` to the folder of each agent, and those copies are committed. `pctl` also runs
in repositories written by other people, and Git carries links. In 0.1.0 a link could take `init` and
`sync` outside the project, and `sync` could delete the only copy of a skill.

A first correction followed links that stayed in the project. An independent review showed that it copied the
content of a file ignored by Git into a folder that is committed, that a link to the copies still lost
them, and that links between folders multiplied the files at each level.

## Decision

- Nothing in `.agents/` is read through a link, wherever it leads. This includes `.agents`, `.agents/skills` and
  `.agents/agents` themselves.
- `sync` stops before changing anything and names the link; `doctor` and `sync --verify` report it; `init`
  copies the other files.
- Links in `.claude/` are read only to compare. `init` never writes through them, and `sync` refuses when
  `.claude` itself is a link.
- All this applies to the agents of `pctl.json` that need copies; without one, `.agents/` is not examined.

## Consequences

- A skill shared between projects through a link has to be copied into `.agents/`, or installed by a tool
  that writes real files.
- A skill folder with links of its own, such as `node_modules/.bin`, stops `sync`: dependencies do not belong
  in `.agents/`.
- The rule needs no comparison of real paths, which differ between systems (letter case, short names).
