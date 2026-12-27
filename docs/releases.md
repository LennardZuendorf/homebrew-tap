# How releases arrive

The release contract between a product and this tap. Read it before you add a project or change a
workflow or a script. Back to the [README](../README.md).

One contract holds for every product. A product that follows it can release without touching the tap.

## What a product owns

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

## What the tap does

- **`publish.yml`** reconciles all projects on every dispatch, on every push to `main` and on demand.
  It renders each project that has a newer release with that project's render script at its tag,
  runs `brew style` on the output, validates every URL and hash against the release's `SHA256SUMS`, then opens one
  `publish/<repo>` PR per project with squash auto-merge. A failed project turns the run red
  without blocking the others.
- A project the tap already carries is also checked against its release's `SHA256SUMS`. Replaced
  or missing assets turn the run red and name the asset.
- **`ci.yml`** gates every PR (see [checks](checks.md)), and after each merge installs the changed packages
  from the public tap.
- **`retry.yml`** re-runs a failed `CI` run once when every failed job is one GitHub never
  started (macOS arm64 capacity, "not acquired by Runner"). Any real failure is left red.
- **Manual recovery:** `gh workflow run publish.yml -R LennardZuendorf/homebrew-tap`.

## Owner settings

Set these once:

1. Allow auto-merge in this repository's settings.
2. Create a fine-grained PAT for this repository only, with Contents read/write and Pull requests
   read/write. Store it as `HOMEBREW_TAP_TOKEN` here **and** in every product repository. It is
   required here: PRs opened or merged with the workflow's own `GITHUB_TOKEN` start no other
   workflow, so `ci` would never run and nothing would merge. `publish.yml` fails if it is unset.
3. In the ruleset for `main`, require the check `ci` and up-to-date branches.

## Layout and ownership

- Every package is a file in `Formula/` or `Casks/`, named after its token, and listed in
  `packages.json` with its owning project.
- Products never write tap files. The tap's reconciler (`publish.yml`) renders and
  commits every package file; only the tap changes `README.md`, `docs/`, `Taskfile.yml`,
  `packages.json`, `scripts/` or `.github/`.
- A formula or cask's `homepage` must name its owning project.
- Stable releases only. A prerelease is never published here, and a publisher never moves the
  tap to an older version.

## Adding a project

1. The project ships the product side of the contract above: render script, release workflow,
   notify job, `HOMEBREW_TAP_TOKEN` secret.
2. One tap PR adds the project's packages to `packages.json`. This may land before the first
   release: a project with no package files yet is pending. The layout check allows it, CI skips
   it, and the reconciler skips it until a stable release exists.
3. The first stable release notifies the tap; `publish.yml` renders the project's first files and
   opens the PR, which `ci` proves like any other release. Later releases arrive the same way.

The tap's own tests use frozen copies under `scripts/fixtures/`; they never follow a release.
