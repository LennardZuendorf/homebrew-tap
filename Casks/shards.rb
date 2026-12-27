cask "shards" do
  arch arm: "aarch64-apple-darwin", intel: "x86_64-apple-darwin"

  version "0.7.1"
  sha256 arm:   "54aca9a423a179fef9531fab981905a3c8fbc612751fe8e29bdaf08d93bc0946",
         intel: "e0d82d74e09bd258956339e77eb4472f87ef77b4b44c793744cbce7fe4c06728"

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
