class Rproxy < Formula
  desc "Local proxy for AI providers"
  homepage "https://github.com/LennardZuendorf/proxy"
  license "MIT"

  on_macos do
    depends_on macos: :sequoia

    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.3.0/rproxy-0.3.0-aarch64-apple-darwin.tar.gz"
      sha256 "05e4d773da9dab5e879b534d6d737894667dfc2a5d314303fbc3b7c4a4a5578f"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.3.0/rproxy-0.3.0-x86_64-apple-darwin.tar.gz"
      sha256 "0b4143d9b219b35c467e34e0e4796c4dddc453bc6307ba5c0b81f5bc38aa586f"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.3.0/rproxy-0.3.0-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "dbe0867f632161f13e4654f3eae6ebbd1d4660ddf6ff85c42574580cfd544d41"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.3.0/rproxy-0.3.0-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "3c585a44582ed47bbdae011a5bc0bdd1f3dd5f94f9148972ea5ebd2b7213af4e"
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
