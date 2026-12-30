class Rproxy < Formula
  desc "Local proxy for AI providers"
  homepage "https://github.com/LennardZuendorf/proxy"
  url "https://github.com/LennardZuendorf/proxy/releases/download/v0.7.1/rproxy-0.7.1-aarch64-apple-darwin.tar.gz"
  sha256 "677e42ed103d97fabaa9da8ad981bb4b15a8c8882b14b04979c9b0a5fe82c552"
  license "Apache-2.0"

  depends_on "node"

  on_macos do
    depends_on arch: :arm64
    depends_on macos: :sequoia
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.7.1/rproxy-0.7.1-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "35956e81d4e34467b4139e8499abf49825d6d2b56549b1b190feff4f5632a27f"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.7.1/rproxy-0.7.1-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "72156510c8b03f393173fc0f8ce6cf090eb8140ab7d1dd066c872790eaecb75a"
    end
  end

  def install
    bin.install "rproxy"
    pkgshare.install "LICENSE", "THIRD-PARTY-NOTICES.txt"
  end

  test do
    assert_equal "rproxy #{version}", shell_output("#{bin}/rproxy --version").strip
  end
end
