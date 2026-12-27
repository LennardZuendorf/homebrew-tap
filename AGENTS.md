# AGENTS.md

Guidance for agents and contributors. `CLAUDE.md` links here; edit only this file.

This is the shared Homebrew tap. [README.md](README.md) holds the package list and
[docs/releases.md](docs/releases.md) the release contract every product follows; read both before you change a
workflow or a script.

## CI and tests

CI runs only what the changed files can affect. The contract is [docs/checks.md](docs/checks.md). Keep it that way:

- **One pull request workflow.** Add a step or job to `ci.yml`, never a second workflow for pull requests. `publish.yml`, `notify.yml` and
  `retry.yml` belong to releases.
- **Shared names only.** Jobs are `changes`, `lint`, `test`, `test (macos)` and `ci`; the `public …` jobs run
  after a merge. `ci` is the one check a ruleset requires.
- **The rules say what to skip.** They live in `scripts/changes.mjs`. When you add a top-level folder, add a
  rule and a case in `scripts/changes.test.mjs`. A path without a rule runs everything.
- **Tests have a place.** Script tests sit next to the script as `scripts/<name>.test.mjs`; frozen inputs go in
  `scripts/fixtures/`. Name a test after the behaviour it covers.
- **Test the product.** Do not add tests that pin docs wording, source text or the shape of CI.
- **Run `task check` before you push.** It picks the same checks as a pull request.
