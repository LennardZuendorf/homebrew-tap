cask "shards" do
  arch arm: "aarch64-apple-darwin", intel: "x86_64-apple-darwin"

  version "0.4.1"
  sha256 arm:   "d5a6a41278be6e60d1ab3341cdede5b9409fcdf7b34d3e148c6d1c85fc0d9077",
         intel: "1a0a6fe342fbc8deadfd571eee8206d86be00f9507ae4253db3cbcbeb0f0d2d4"

  url "https://github.com/LennardZuendorf/shards/releases/download/v#{version}/Shards-#{version}-#{arch}.dmg"
  name "Shards"
  desc "Multiplayer Markdown task manager for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"

  # No `MacOS` / `MacOSVersion` reference may appear anywhere in this file, not even inside an
  # `on_macos do` block: Homebrew evaluates the cask body while LOADING the tap (and `brew tap`
  # readall-validates across simulated OS/arch), so a constant that only exists on macOS raises
  # `uninitialized constant …MacOS` and makes the whole shared tap uninstallable on Linux — taking
  # vibe-kit with it. The macOS 13.3 floor therefore lives in `depends_on macos:` plus the caveat;
  # the minor-version part cannot be expressed as a dependency and is stated in prose only.
  # Stanza order follows `brew style` (Cask/StanzaOrder): url block, depends_on, app, caveats last.
  depends_on formula: "LennardZuendorf/tap/shards-cli"
  depends_on macos: :ventura

  app "Shards.app"

  caveats <<~EOS
    Requires macOS 13.3 or later.
    This application has no Developer ID signature or Apple notarization.
    If macOS blocks the first launch, use System Settings > Privacy & Security > Open Anyway.
  EOS
end
