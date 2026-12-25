class Rproxy < Formula
  desc "Local proxy for AI providers"
  homepage "https://github.com/LennardZuendorf/proxy"
  license "MIT"

  on_macos do
    depends_on macos: :sequoia

    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.5.0/rproxy-0.5.0-aarch64-apple-darwin.tar.gz"
      sha256 "df3143544d6d28ad78d2d993613fdaad77f9abe255d1c2c84e34e1dc65232c90"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.5.0/rproxy-0.5.0-x86_64-apple-darwin.tar.gz"
      sha256 "a3e6561298c9e967b489a4965e85d9084fd236d3ae9fc5a7ce51478a08c81bb7"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.5.0/rproxy-0.5.0-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "57b81c973243ce0d8ffe3005a58100aa2ccae56328244be823546a607e5e4e74"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/proxy/releases/download/v0.5.0/rproxy-0.5.0-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "0d4f855e23daabe7b76cf1d051f2ebef501bcba300d5f71cf33a4f9395b7442b"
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
