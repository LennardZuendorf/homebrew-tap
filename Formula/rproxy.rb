class Rproxy < Formula
  desc "Local proxy for AI providers"
  homepage "https://github.com/LennardZuendorf/proxy"
  license "Apache-2.0"

  on_macos do
    depends_on macos: :sequoia

    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.6.0/rproxy-0.6.0-aarch64-apple-darwin.tar.gz"
      sha256 "9d4b223f6d5e65940e09bbf2410b62917071e13c90b4e5e70cca39af145c6d8c"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.6.0/rproxy-0.6.0-x86_64-apple-darwin.tar.gz"
      sha256 "f09c8a30906b1985912ff2e80b6cc8a5ac826c2372bb7d7b086d4c0030b79480"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.6.0/rproxy-0.6.0-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "5f3f5a4db045c2db914567a010f7c0d8cc159fd7d6601018cf5b23fe3aa899b5"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.6.0/rproxy-0.6.0-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "01f954545ae74cddafbc02b5c9f635d0c4ee5536e0ccdca6a588c1159e9d0ccd"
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
