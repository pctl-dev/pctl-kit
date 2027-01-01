# Running the project

How to use `pctl` for real while you change it, and what usually breaks. The skill `verify-change` follows this page;
its step 2 says when this page may be corrected.

## Start

There is nothing to build and nothing to install to run it. Tests, coverage and `doctor` need only Node; the linter needs
`npm ci --ignore-scripts`.

Run it from an **empty temporary folder**, never from a project with work in it. `<repo>` is the folder of this repository:

```
node <repo>/bin/pctl.mjs init --yes --lang en --agents claude-code,antigravity
node <repo>/bin/pctl.mjs doctor
node <repo>/bin/pctl.mjs sync --verify
```

The three must end with exit code 0. When a text or a template changed, repeat the three in
**another** empty folder with `--lang pt-BR`: in the same folder, `init` keeps the English files. Delete the folders at
the end.

To check what users will install, run `npm run smoke` here: it packs the files, installs the package in a temporary
folder and runs it.

## What usually breaks

| Try | Expected |
| --- | -------- |
| `doctor` before `init` | exit code 1, and each failure says the next step |
| `init` twice, with a file changed by the user in between | the file is kept; only `--force` overwrites it |
| a skill edited in `.agents/`, then `sync --verify`, `sync`, `sync --verify` | exit codes 1, 0, 0 |
| `{ bad` inside `pctl.json`, then `doctor` | a message about invalid JSON, not a stack trace |
| `.claude` as a link to another folder, then `sync` | refused with exit code 1; the other folder does not change |

Paths and line endings differ on Windows, and links need permission there. This page was checked on macOS; the tests run on
the three systems in the CI of each pull request.
