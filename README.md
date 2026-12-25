<div align="center">

# LennardZuendorf/tap

**Homebrew packages for vibe, Shards, rproxy and mesh, on macOS and Linux.**

[![ci](https://img.shields.io/github/actions/workflow/status/LennardZuendorf/homebrew-tap/ci.yml?branch=main&label=ci&labelColor=2A2A30)](https://github.com/LennardZuendorf/homebrew-tap/actions/workflows/ci.yml)

[Packages](#packages) · [Package notes](#package-notes) · [Checks](#checks) · [Release contract](#how-releases-arrive) · [Add a project](#adding-a-project)

</div>

One tap serves several projects. Every package is its project's latest stable release, and the tap updates itself when a
project publishes one. There are no prereleases here.

## Packages

| Package | Install | Runs on | Owner |
|---|---|---|---|
| `vibe-kit` | `brew install LennardZuendorf/tap/vibe-kit` | macOS, Linux | [vibe](https://github.com/LennardZuendorf/vibe) |
| `shards-cli` | `brew install LennardZuendorf/tap/shards-cli` | macOS, Linux | [shards](https://github.com/LennardZuendorf/shards) |
| `shards` (desktop app) | `brew install --cask LennardZuendorf/tap/shards` | macOS 13.3+ | [shards](https://github.com/LennardZuendorf/shards) |
| `rproxy` | `brew install LennardZuendorf/tap/rproxy` | macOS 15+, Linux | [proxy](https://github.com/LennardZuendorf/proxy) |
| `rproxy-ui` (menu bar app) | `brew install --cask LennardZuendorf/tap/rproxy-ui` | macOS 15+ | [proxy](https://github.com/LennardZuendorf/proxy) |
| `mesh` | `brew install LennardZuendorf/tap/mesh` | macOS, Linux | [mesh](https://github.com/LennardZuendorf/mesh) |

All packages support x86_64 and arm64. The authoritative list is [`packages.json`](packages.json).

To update one package, for example `mesh`:

```sh
brew update
brew upgrade LennardZuendorf/tap/mesh
```

To remove a package, use `brew uninstall <package>`, or `brew uninstall --cask <package>` for the two apps. No uninstall
removes a vault or configuration.

## Package notes

**vibe-kit** installs the `vibe` command, plus `vibekit`, `vibe-spec` and `vibe-flow` as other names for the same binary.
Run `vibe install` afterwards to wire it into your agents, and `vibe doctor` to see what is connected.

**shards-cli** installs `shards` and `shards-mcp` with shell completions. It conflicts with Homebrew's `crystal` formula,
which also installs a `shards` executable: choose one before you install.

**shards** is the desktop app. It installs `shards-cli` with it.

**rproxy** installs the `rproxy` command and its license notices.

**rproxy-ui** is the menu bar app. It installs `rproxy` with it and needs `rproxy` 0.5.0 or later. To update an older
command, run `brew upgrade LennardZuendorf/tap/rproxy`.

**mesh** installs the `meshed` command. **Running `meshed` without a mode syncs every configured repository: it fetches,
commits, merges and pushes.** Check a configuration first with `meshed --config PATH --check`.

**First launch of the two apps.** They have no Developer ID signature and no Apple notarization. If macOS blocks the first
launch, use System Settings → Privacy & Security → Open Anyway.

## Layout and ownership

- Every package is a file in `Formula/` or `Casks/`, named after its token, and listed in
  `packages.json` with its owning project.
- Products never write tap files. The tap's reconciler (`publish.yml`) renders and
  commits every package file; only the tap changes `README.md`, `Taskfile.yml`, `packages.json`,
  `scripts/` or `.github/`.
- A formula or cask's `homepage` must name its owning project.
- Stable releases only. A prerelease is never published here, and a publisher never moves the
  tap to an older version.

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
Intel Macs or arm64 Linux: `test` still downloads those assets and compares their hashes.

```sh
task check              # what a pull request would run for your changes
task check -- --all     # everything
task check -- --brew    # also tap this checkout (committed state) and install the packages
```

## How releases arrive

One contract for every product. A product that follows it can release without touching the tap.

### What a product owns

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

### What the tap does

- **`publish.yml`** reconciles all projects on every dispatch, on every push to `main` and on demand.
  It renders each project with that project's render script at its tag, runs `brew style` on the
  output, validates every URL and hash against the release's `SHA256SUMS`, then opens one
  `publish/<repo>` PR per project with squash auto-merge. A failed project turns the run red
  without blocking the others.
- A project the tap already carries is also checked against its release's `SHA256SUMS`. Replaced
  or missing assets turn the run red and name the asset.
- **`ci.yml`** gates every PR (see [Checks](#checks)), and after each merge installs the changed packages
  from the public tap.
- **`retry.yml`** re-runs a failed `CI` run once when every failed job is one GitHub never
  started (macOS arm64 capacity, "not acquired by Runner"). Any real failure is left red.
- **Manual recovery:** `gh workflow run publish.yml -R LennardZuendorf/homebrew-tap`.

### Owner settings

Set these once:

1. Allow auto-merge in this repository's settings.
2. Create a fine-grained PAT for this repository only, with Contents read/write and Pull requests
   read/write. Store it as `HOMEBREW_TAP_TOKEN` here **and** in every product repository. It is
   required here: PRs opened or merged with the workflow's own `GITHUB_TOKEN` start no other
   workflow, so `ci` would never run and nothing would merge. `publish.yml` fails if it is unset.
3. In the ruleset "Main Protection", require the check `ci` and up-to-date branches.

## Adding a project

1. The project ships the product side of the contract above: render script, release workflow,
   notify job, `HOMEBREW_TAP_TOKEN` secret.
2. One tap PR adds the project's packages to `packages.json`. This may land before the first
   release: a project with no package files yet is pending. The layout check allows it, CI skips
   it, and the reconciler skips it until a stable release exists.
3. The first stable release notifies the tap; `publish.yml` renders the project's first files and
   opens the PR, which `ci` proves like any other release. Later releases arrive the same way.

The tap's own tests use frozen copies under `scripts/fixtures/`; they never follow a release.

## Contributing

A package that fails to install or upgrade is a [tap issue](https://github.com/LennardZuendorf/homebrew-tap/issues). A bug
in the program itself belongs in its owner's repository. The files in `Formula/` and
`Casks/` are rendered, so fix the owner's render script instead of the file. Run `task check` before you open a pull request.
