cask "rproxy-ui" do
  arch arm: "aarch64-apple-darwin", intel: "x86_64-apple-darwin"

  version "0.6.0"
  sha256 arm:   "f05e0f51ab667f0212ab775ef28b50cff745d62349537c1b2ea99fc8ba65b3dc",
         intel: "02638aa64fde6959b8b6aae0ff3db37024202a5633eeafb8c90649a997aa2f75"

  url "https://github.com/LennardZuendorf/proxy/releases/download/v#{version}/rproxy-ui-#{version}-#{arch}.dmg"
  name "rproxy"
  desc "Menu bar controls and status for the rproxy service"
  homepage "https://github.com/LennardZuendorf/proxy"

  depends_on formula: "LennardZuendorf/tap/rproxy"
  depends_on macos: :sequoia

  app "rproxy.app"

  caveats <<~EOS
    Requires rproxy 0.5.0 or later. To update an older Homebrew installation, run:
      brew upgrade LennardZuendorf/tap/rproxy
    This application has no Developer ID signature or Apple notarization.
    If macOS blocks the first launch, use System Settings > Privacy & Security > Open Anyway.
  EOS
end
