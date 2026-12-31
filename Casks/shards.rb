cask "shards" do
  arch arm: "aarch64-apple-darwin", intel: "x86_64-apple-darwin"

  version "0.8.0"
  sha256 arm:   "9efeca24f33e8a7e813f36f18dee5dc3bd72667a6598dca6f9fc0c0b43c244f0",
         intel: "c822faa39eb52aedcda0ddac810a9d5575c8081a95df13b67bd9f16e4d1d4fc6"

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
