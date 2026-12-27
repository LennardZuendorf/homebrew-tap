# Checks

What CI runs for a change to this tap, and how to run it locally. Back to the [README](../README.md).

`ci.yml` runs on pull requests. `scripts/changes.mjs` picks what the changed files can affect,
and `scripts/check.mjs` holds the commands, which [Task](https://taskfile.dev) runs locally too.

| Job | What it checks | Runs when |
|---|---|---|
| `lint` | Ruby and Node syntax, registry, layout and release order, workflow syntax, `brew style`, `brew readall` for every OS and arch, formula audit | anything but docs changed |
| `test` | script tests; download and hash of every OS and arch; Linux install and `brew test` | a formula, cask, script or tooling changed |
| `test (macos)` | Apple silicon install and `brew test`; cask audit, install and removal | a formula, cask or tooling changed |
| `ci` | the one result to look at: every job above did what the changes called for | always |

A changed formula or cask is checked on its own. A change to the tooling (workflows, scripts,
`packages.json`, or any file the rules do not know) checks every package. No runner installs on
Intel Macs or arm64 Linux: `test` still downloads those assets and compares their hashes.

```bash
task check              # what a pull request would run for your changes
task check -- --all     # everything
task check -- --brew    # also tap this checkout (committed state) and install the packages
```
