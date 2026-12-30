cask "rproxy-ui" do
  version "0.7.1"
  sha256 "d4e9b20aa97e448f0fd8133c48b1935bfbbee757ede6835eab7c6523f090cf30"

  url "https://github.com/LennardZuendorf/proxy/releases/download/v#{version}/rproxy-ui-#{version}-aarch64-apple-darwin.dmg"
  name "rproxy"
  desc "Menu bar controls and status for the rproxy service"
  homepage "https://github.com/LennardZuendorf/proxy"

  depends_on arch: :arm64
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
