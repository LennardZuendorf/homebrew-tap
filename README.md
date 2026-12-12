# LennardZuendorf/tap

Homebrew tap for LennardZuendorf projects. One tap serves several products; each
package names the project that owns it.

| Package | Install | Owner |
|---|---|---|
| `vibe-kit` (formula) | `brew install LennardZuendorf/tap/vibe-kit` | [LennardZuendorf/vibe](https://github.com/LennardZuendorf/vibe) |
| `shards-cli` (formula) | `brew install LennardZuendorf/tap/shards-cli` | [LennardZuendorf/shards](https://github.com/LennardZuendorf/shards) |
| `shards` (cask, desktop app) | `brew install --cask LennardZuendorf/tap/shards` | [LennardZuendorf/shards](https://github.com/LennardZuendorf/shards) |
| `rproxy` (formula) | `brew install LennardZuendorf/tap/rproxy` | [LennardZuendorf/proxy](https://github.com/LennardZuendorf/proxy) |

The authoritative list is [`packages.json`](packages.json).

## Package notes

**vibe-kit** puts the `vibe` binary on your PATH and installs nothing else. Run `vibe install`
afterwards to wire it into your agents, and `vibe doctor` to see what is connected.
macOS and Linux, x86_64 and arm64.

**shards-cli** installs `shards` and `shards-mcp` with shell completions. It conflicts with
Homebrew's `crystal` formula, which also installs a `shards` executable: choose one before
installing. macOS and Linux, x86_64 and arm64.
The `shards` cask installs the desktop app and depends on `shards-cli`. It is macOS-only and
requires macOS 13.3 or later. The macOS builds have no Developer ID signature or
notarization; if macOS blocks the first launch, use System Settings → Privacy & Security →
Open Anyway.

**rproxy** installs the single `rproxy` binary and nothing else apart from license notices
in `pkgshare`. macOS 15 or later and Linux, x86_64 and arm64.

Uninstall with `brew uninstall vibe-kit`, `brew uninstall shards-cli` or
`brew uninstall --cask shards`. No uninstall removes a vault or configuration.

## Layout and ownership

- Every package is a file in `Formula/` or `Casks/`, named after its token, and listed in
  `packages.json` with its owning project.
- Products no longer write tap files. The tap's reconciler (`publish.yml`) renders and
  commits every package file; only the tap changes `README.md`, `packages.json`, `scripts/`
  or `.github/`.
- A formula or cask's `homepage` must name its owning project.
- Stable releases only. A prerelease is never published here, and a publisher never moves the
  tap to an older version.
- Adding a project: add its packages to `packages.json`, give the project a
  `packaging/homebrew/render`, then run the reconciler.

`node scripts/check-tap.mjs check` validates the registry and the layout. CI runs it with the
Ruby syntax, `brew style`, `brew audit` and an install and test of every package on each
runner its platforms name.

## How releases arrive

- **Contract.** Each product has `packaging/homebrew/render <release-dir> <out-dir>` at its
  release tag. After a stable release is public, the product sends `repository_dispatch`
  (`event_type: release`) to this repo using `HOMEBREW_TAP_TOKEN`. That step fails if the
  token is missing.
- **`publish.yml`** reconciles all projects: it renders each through its render script at its
  tag and opens one `publish/<repo>` PR per project with squash auto-merge, which lands after
  `verify` passes. A failed project turns the run red without blocking the others. The
  release-ordering check (`scripts/check-release-order.mjs`) runs in `verify.yml`'s `registry`
  job through `node scripts/check-tap.mjs check`. It rejects removal, an older version, or
  changed URLs or hashes for the same version.
- **Manual recovery:** `gh workflow run publish.yml -R LennardZuendorf/homebrew-tap`.
- **Owner settings, once:**
  1. Allow auto-merge in the repository settings.
  2. Create a fine-grained PAT on this repo only with Contents read/write and Pull requests
     read/write. Store it as `HOMEBREW_TAP_TOKEN` in homebrew-tap, vibe, shards and proxy.
  3. In the ruleset "Main Protection", require the check `verify` and up-to-date branches.

  Until auto-merge has been proven once (a first successful unattended merge), a reconciler
  PR may wait for a manual merge.

- **Migration order (one time):**
  1. Merge open PR #10 (vibe-kit 0.6.1) by hand under the current ruleset.
  2. Merge this tap change.
  3. Switch the ruleset's required check to `verify`.
  4. Merge the vibe, shards and proxy changes in any order.

  Existing release tags have no `packaging/homebrew/render`, so a tap that is behind them
  would fail the first reconcile.
