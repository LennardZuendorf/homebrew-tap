cask "shards" do
  arch arm: "aarch64-apple-darwin", intel: "x86_64-apple-darwin"

  version "0.7.2"
  sha256 arm:   "8070eeaaecb71d7e24874b3c7f2029fb8325fd2a61d3223f03409c9d9b714acd",
         intel: "291dd861f9d8b57addf844baef676d1c35a8ba5bc64189a17f74afe45e3479f1"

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
