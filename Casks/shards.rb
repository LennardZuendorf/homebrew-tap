cask "shards" do
  arch arm: "aarch64-apple-darwin", intel: "x86_64-apple-darwin"

  version "0.5.1"
  sha256 arm:   "814c827fc6bd0152ec89f215b587558e6e807de38e22b4894067bd7fd829d69a",
         intel: "9b418d6af591616d0d7eecf9217d039b05a33c1d0f90a3f2656f6707987a32fe"

  url "https://github.com/LennardZuendorf/shards/releases/download/v#{version}/Shards-#{version}-#{arch}.dmg"
  name "Shards"
  desc "Multiplayer Markdown task manager for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"

  # No `MacOS` / `MacOSVersion` reference may appear anywhere in this file, not even inside an
  # `on_macos do` block: Homebrew evaluates the cask body while LOADING the tap (and `brew tap`
  # readall-validates across simulated OS/arch), so a constant that only exists on macOS raises
  # `uninitialized constant …MacOS` and makes the whole shared tap uninstallable on Linux — taking
  # vibe-kit with it. The 13.3 floor therefore lives in `depends_on macos:` and the caveat; the
  # minor-version part cannot be expressed as a dependency and is stated in prose only.
  depends_on formula: "LennardZuendorf/tap/shards-cli"
  depends_on macos: :ventura

  app "Shards.app"

  caveats <<~EOS
    Requires macOS 13.3 or later.
    This application has no Developer ID signature or Apple notarization.
    If macOS blocks the first launch, use System Settings > Privacy & Security > Open Anyway.
  EOS
end
