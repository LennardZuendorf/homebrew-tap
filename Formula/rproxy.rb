class Rproxy < Formula
  desc "Local proxy for AI providers"
  homepage "https://github.com/LennardZuendorf/proxy"
  license "MIT"

  on_macos do
    depends_on macos: :sequoia

    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.2.0/rproxy-0.2.0-aarch64-apple-darwin.tar.gz"
      sha256 "acab8a4cdf4891ce0028b8e61257ba92ed971fbfabccbeb18c51d7c12d741055"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.2.0/rproxy-0.2.0-x86_64-apple-darwin.tar.gz"
      sha256 "9932959ebd8dc87d25056ebd623a51548a8a1c4843b8837d8b73e284095b8d92"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.2.0/rproxy-0.2.0-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "14480a2c4b20e4d4ac4a35888f1deb57b00d63838626d97cff308809212b2a05"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.2.0/rproxy-0.2.0-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "d1ba6ab3f6fe1871ecf20b14a41e0ec2ddf80b8cc1ee60528089508d6102c4f5"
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
