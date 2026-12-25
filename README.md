# LennardZuendorf/tap

Homebrew tap for LennardZuendorf projects. One tap serves several products; each
package names the project that owns it.

| Package | Install | Owner |
|---|---|---|
| `vibe-kit` (formula) | `brew install LennardZuendorf/tap/vibe-kit` | [LennardZuendorf/vibe](https://github.com/LennardZuendorf/vibe) |
| `shards-cli` (formula) | `brew install LennardZuendorf/tap/shards-cli` | [LennardZuendorf/shards](https://github.com/LennardZuendorf/shards) |
| `shards` (cask, desktop app) | `brew install --cask LennardZuendorf/tap/shards` | [LennardZuendorf/shards](https://github.com/LennardZuendorf/shards) |
| `rproxy` (formula) | `brew install LennardZuendorf/tap/rproxy` | [LennardZuendorf/proxy](https://github.com/LennardZuendorf/proxy) |
| `rproxy-ui` (cask, menu bar app) | `brew install --cask LennardZuendorf/tap/rproxy-ui` | [LennardZuendorf/proxy](https://github.com/LennardZuendorf/proxy) |
| `mesh` (formula) | `brew install LennardZuendorf/tap/mesh` | [LennardZuendorf/mesh](https://github.com/LennardZuendorf/mesh) |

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
The `rproxy-ui` cask installs the rproxy Menu Bar app and depends on `rproxy`.
It requires macOS 15 or later and `rproxy` 0.5.0 or later. To update an older CLI, run
`brew upgrade LennardZuendorf/tap/rproxy`. If macOS blocks the ad-hoc-signed app on first launch, use
System Settings → Privacy & Security → Open Anyway.

**mesh** installs the native `meshed` CLI and nothing else. Running `meshed` without a mode syncs
every configured repository (fetch, commit, merge, push); check a configuration first with
`meshed --config PATH --check`. macOS and Linux, x86_64 and arm64.

Uninstall with `brew uninstall vibe-kit`, `brew uninstall shards-cli` or
`brew uninstall --cask shards`. No uninstall removes a vault or configuration.

## Layout and ownership

- Every package is a file in `Formula/` or `Casks/`, named after its token, and listed in
  `packages.json` with its owning project.
- Products no longer write tap files. The tap's reconciler (`publish.yml`) renders and
  commits every package file; only the tap changes `README.md`, `Taskfile.yml`, `packages.json`,
  `scripts/` or `.github/`.
- A formula or cask's `homepage` must name its owning project.
- Stable releases only. A prerelease is never published here, and a publisher never moves the
  tap to an older version.
- Adding a project: see **Adding a project** below.

## Checks

`ci.yml` runs on pull requests. `scripts/changes.mjs` picks what the changed files can affect,
and `scripts/check.mjs` holds the commands, which [Task](https://taskfile.dev) runs locally too.

| Job | What it checks | Runs when |
|---|---|---|
| `lint` | Ruby and Node syntax, registry, layout and release order, workflow syntax, `brew style`, `brew readall` for every OS and arch, formula audit | anything but docs changed |
| `test` | script tests; download and hash of every OS and arch; Linux install and `brew test` | a formula, cask, script or tooling changed |
| `test (macos)` | Apple silicon install and `brew test`; cask audit, install and removal | a formula, cask or tooling changed |
| `ci` | the one required check: every job above did what the changes called for | always |

A changed formula or cask is checked on its own. A change to the tooling (workflows, scripts,
`packages.json`, or any file the rules do not know) checks every package. No runner installs on
Intel: `test` still downloads the Intel assets and compares their hashes.

```sh
task check              # what a pull request would run for your changes
task check -- --all     # everything
task check -- --brew    # also tap this checkout (committed state) and install the packages
```

## How releases arrive

One contract for every product. A product that follows it can release without touching the tap.

**What a product owns**

1. `packaging/homebrew/render <release-dir> <out-dir>` at every release tag. It reads the release
   assets and `SHA256SUMS`, writes only its own `Formula/` and `Casks/` files, needs no network or
   token, and its output passes `brew style`. Only POSIX `sh`, `node` and `python3` as found on
   `ubuntu-latest` may be used.
2. A stable `vMAJOR.MINOR.PATCH` release with every asset and a `SHA256SUMS` asset, published as
   GitHub's latest release. Prereleases never reach the tap.
3. **Immutable assets.** An asset is never replaced once the release is public (no
   `gh release upload --clobber` on a published release). A broken release gets a new patch
   version. Replacing bytes under the same version breaks every pinned `sha256`, and the tap
   refuses to re-pin a version it already carries.
4. One notify job at the end of the release run, through this tap's shared workflow:

   ```yaml
   notify-tap:
     needs: publish            # the job that made the release public
     if: <stable tags only>
     uses: LennardZuendorf/homebrew-tap/.github/workflows/notify.yml@main
     secrets:
       token: ${{ secrets.HOMEBREW_TAP_TOKEN }}
   ```

   The release run never waits for the tap. The reconciler takes longer than the release run should
   stay open (render, the tap's CI, then the merge), so a product-side wait can only fail a
   release whose assets are already public.

**What the tap does**

- **`publish.yml`** reconciles all projects on every dispatch, on every push to `main` and on demand.
  It renders each project with that project's render script at its tag, runs `brew style` on the
  output, validates every URL and hash against the release's `SHA256SUMS`, then opens one
  `publish/<repo>` PR per project with squash auto-merge. A failed project turns the run red
  without blocking the others.
- A project the tap already carries is also checked against its release's `SHA256SUMS`. Replaced
  or missing assets turn the run red and name the asset.
- **`ci.yml`** gates every PR (see **Checks**), and after each merge installs the changed packages
  from the public tap.
- **`retry.yml`** re-runs a failed `CI` run once when every failed job is one GitHub never
  started (macOS arm64 capacity, "not acquired by Runner"). Any real failure is left red.
- **Manual recovery:** `gh workflow run publish.yml -R LennardZuendorf/homebrew-tap`.

**Owner settings, once**

1. Allow auto-merge in this repository's settings.
2. Create a fine-grained PAT for this repository only, with Contents read/write and Pull requests
   read/write. Store it as `HOMEBREW_TAP_TOKEN` here **and** in every product repository. It is
   required here: PRs opened or merged with the workflow's own `GITHUB_TOKEN` start no other
   workflow, so `ci` would never run and nothing would merge. `publish.yml` fails if it is unset.
3. In the ruleset "Main Protection", require the check `ci` and up-to-date branches.

## Adding a project

1. The project ships the product side of the contract above: render script, release workflow,
   notify job, `HOMEBREW_TAP_TOKEN` secret.
2. The project's packages go into `packages.json`.
3. One tap PR adds the project's packages to `packages.json`. This may land before the first
   release: a project with no package files yet is pending. The layout check allows it, CI skips
   it, and the reconciler skips it until a stable release exists.
4. The first stable release notifies the tap; `publish.yml` renders the project's first files and
   opens the PR, which `ci` proves like any other release. Later releases arrive the same way.

The tap's own tests use frozen copies under `scripts/fixtures/`; they never follow a release.
