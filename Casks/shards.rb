cask "shards" do
  arch arm: "aarch64-apple-darwin", intel: "x86_64-apple-darwin"

  version "0.4.0"
  sha256 arm:   "366f56ef4d5334d6e0ad6b8e3ebaa8f87e26ffb41a19ac47dc4c2d3eacb9df7e",
         intel: "a3e3e7cad1541e3e751f33d54db5bfca63c9de711b31535db5a9d46067d8bf54"

  url "https://github.com/LennardZuendorf/shards/releases/download/v0.4.0/Shards-0.4.0-#{arch}.dmg"
  name "Shards"
  desc "Multiplayer Markdown task manager for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"

  depends_on formula: "LennardZuendorf/tap/shards-cli"
  depends_on macos: :ventura

  app "Shards.app"

  # Homebrew release dependencies cannot express the required minor-version floor.
  odie "Shards requires macOS 13.3 or later." if MacOS.version < MacOSVersion.new("13.3")

  caveats <<~EOS
    Requires macOS 13.3 or later.
    This application has no Developer ID signature or Apple notarization.
    If macOS blocks the first launch, use System Settings > Privacy & Security > Open Anyway.
  EOS
end
