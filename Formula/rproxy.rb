class Rproxy < Formula
  desc "Local proxy for AI providers"
  homepage "https://github.com/LennardZuendorf/proxy"
  license "MIT"

  on_macos do
    depends_on macos: :sequoia

    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.1.0/rproxy-0.1.0-aarch64-apple-darwin.tar.gz"
      sha256 "a663cc45d86a6d46810998c265783153f3cfe48564a48505e7fcbf2b5e7a6b81"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.1.0/rproxy-0.1.0-x86_64-apple-darwin.tar.gz"
      sha256 "dbf4c8e93ac823dc45b293d4261ac9de01fb0d124d209e668ef99e204faffd64"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.1.0/rproxy-0.1.0-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "55de1083ff3aa99830c5f45196a6dbd4dd463ee65a5a7788e5235745eb2c4e98"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.1.0/rproxy-0.1.0-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "0ddebc07a12a69a58dd8694be142a5562c6e3d732e938399202dbd5396f0c1d1"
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
