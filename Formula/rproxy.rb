class Rproxy < Formula
  desc "Local proxy for AI providers"
  homepage "https://github.com/LennardZuendorf/proxy"
  license "MIT"

  on_macos do
    depends_on macos: :sequoia

    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.4.0/rproxy-0.4.0-aarch64-apple-darwin.tar.gz"
      sha256 "7956192cd0bff1e6fd960e3a0dc2451d5fc308c1f8fd948e148382418b6c4b7c"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.4.0/rproxy-0.4.0-x86_64-apple-darwin.tar.gz"
      sha256 "98195f5c95b8c88c350f18ddb912a0501d79c7d34da9835b69f3a12f018e49a8"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.4.0/rproxy-0.4.0-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "3be30ec7b3c49701e07d69dbba1e51a289ce9ad271aad6c728452ca9d37125e4"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.4.0/rproxy-0.4.0-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "9fbbcb4c80c5be380703ade8881b90716e11e9e4d3e74618212c8c66797aa930"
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
