cask "shards" do
  arch arm: "aarch64-apple-darwin", intel: "x86_64-apple-darwin"

  version "0.4.1"
  sha256 arm:   "d5a6a41278be6e60d1ab3341cdede5b9409fcdf7b34d3e148c6d1c85fc0d9077",
         intel: "1a0a6fe342fbc8deadfd571eee8206d86be00f9507ae4253db3cbcbeb0f0d2d4"

  url "https://github.com/LennardZuendorf/shards/releases/download/v#{version}/Shards-#{version}-#{arch}.dmg"
  name "Shards"
  desc "Multiplayer Markdown task manager for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"

  # macOS-only, and must stay inside this block: Homebrew evaluates the whole cask while loading the
  # tap, and MacOS/MacOSVersion do not exist on Linux, so a top-level guard makes the entire tap
  # unreadable there ("Cannot tap lennardzuendorf/tap: invalid syntax in tap") and takes every other
  # formula in it down too, including vibe-kit. On Linux this is a stub Homebrew declines to install.
  on_macos do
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
end
