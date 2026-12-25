cask "rproxy-ui" do
  arch arm: "aarch64-apple-darwin", intel: "x86_64-apple-darwin"

  version "0.5.0"
  sha256 arm:   "2cd5cbd6f5a554ce0551a06e31fb5bdbf8f53bf0e871a95930b985e9ae297ac1",
         intel: "38e28432273823cea890f320aa790fa6fc049db209bac0a22250124240e0c088"

  url "https://github.com/LennardZuendorf/proxy/releases/download/v#{version}/rproxy-ui-#{version}-#{arch}.dmg"
  name "rproxy Menu Bar"
  desc "Menu bar controls and status for the rproxy service"
  homepage "https://github.com/LennardZuendorf/proxy"

  depends_on formula: "LennardZuendorf/tap/rproxy"
  depends_on macos: :sequoia

  app "rproxy Menu Bar.app"

  caveats <<~EOS
    Requires rproxy 0.5.0 or later. To update an older Homebrew installation, run:
      brew upgrade LennardZuendorf/tap/rproxy
    This application has no Developer ID signature or Apple notarization.
    If macOS blocks the first launch, use System Settings > Privacy & Security > Open Anyway.
  EOS
end
