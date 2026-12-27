# LennardZuendorf/tap

**Install vibe, Shards, rproxy and mesh with Homebrew, on macOS and Linux.**

[![ci](https://img.shields.io/github/actions/workflow/status/LennardZuendorf/homebrew-tap/ci.yml?branch=main&label=ci&labelColor=2A2A30)](https://github.com/LennardZuendorf/homebrew-tap/actions/workflows/ci.yml)

[Packages](#packages) · [Package notes](#package-notes) · [Good to know](#good-to-know) · [Docs](docs/)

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

```bash
brew update
brew upgrade LennardZuendorf/tap/mesh
```

To remove a package, use `brew uninstall <package>`, or `brew uninstall --cask <package>` for the two apps. Your
vaults and configuration stay in place.

## Package notes

**vibe-kit** installs the `vibe` command, plus `vibekit`, `vibe-spec` and `vibe-flow` as other names for the same binary.
Run `vibe install` afterwards to wire it into your agents, and `vibe doctor` to see what is connected.

**shards-cli** installs `shards`, `shards-mcp` and `shards-daemon`, with shell completions.

**shards** is the desktop app. It installs `shards-cli` with it.

**rproxy** installs the `rproxy` command and its license notices.

**rproxy-ui** is the menu bar app. It installs `rproxy` with it. If you already have `rproxy`, update it first with
`brew upgrade LennardZuendorf/tap/rproxy`.

**mesh** installs the `meshed` command. Check a configuration with `meshed --config PATH --check` before the first run.

## Good to know

- **Running `meshed` without a mode syncs every configured repository.** It fetches, commits, merges and pushes.
- **`shards-cli` conflicts with Homebrew's `crystal` formula**, which also installs a `shards` executable. Choose one
  before you install.
- **The two apps have no Developer ID signature and no Apple notarization.** If macOS blocks the first launch, use
  **System Settings → Privacy & Security → Open Anyway**.

## Documentation

- [How releases arrive](docs/releases.md): the release contract, owner settings and how to add a project
- [Checks](docs/checks.md): what CI runs for a change, and how to run it locally

## Contributing

A package that fails to install or upgrade is a [tap issue](https://github.com/LennardZuendorf/homebrew-tap/issues). A bug
in the program itself belongs in its owner's repository. The files in `Formula/` and `Casks/` are rendered, so fix the
owner's render script instead of the file. Run `task check` before you open a pull request. Conventions are in
[AGENTS.md](AGENTS.md).
