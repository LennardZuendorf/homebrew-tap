class Mesh < Formula
  desc "Back up folders and sync Git repositories"
  homepage "https://github.com/LennardZuendorf/mesh"
  license "Apache-2.0"

  on_macos do
    depends_on arch: :arm64

    on_arm do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.3.2/mesh-0.3.2-aarch64-apple-darwin.tar.gz"
      sha256 "fc12b0605057e5969e3d0bb52ba5056b32b516cf7c0340046228aa89eefeaef5"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.3.2/mesh-0.3.2-aarch64-unknown-linux-musl.tar.gz"
      sha256 "3bebf47dcf11eb7a0fbcc7e121da3c9b2995a7dfe0bf247a46a4008e73d9c947"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.3.2/mesh-0.3.2-x86_64-unknown-linux-musl.tar.gz"
      sha256 "b26ff45708897cc14f9077d3d2d7f5454717ae8c7f2f0eb99884c86abe9ca28f"
    end
  end

  def install
    bin.install "mesh"
    bin.install "meshed"
    bin.install "meshed-daemon"
    bin.install "mesh-identity"
  end

  def caveats
    <<~EOS
      Run mesh help to explore commands. Installation leaves the daemon stopped.
      Running meshed without arguments syncs every configured repository.
      Legacy sync can commit, merge and push. Check the configuration first with
        mesh --config PATH --check
    EOS
  end

  test do
    assert_equal "mesh #{version}", shell_output("#{bin}/mesh --version").strip
    assert_equal "meshed #{version}", shell_output("#{bin}/meshed --version").strip
    assert_equal "meshed-daemon #{version}", shell_output("#{bin}/meshed-daemon --version").strip
    assert_equal "mesh-identity #{version}", shell_output("#{bin}/mesh-identity --version").strip
    (testpath/"repos.json").write <<~JSON
      {"version":1,"repos":[{"id":"example","path":"#{testpath}/work","branch":"main",
      "commitMessage":"chore: save","remotes":[{"name":"origin","url":"#{testpath}/a"},
      {"name":"mirror","url":"#{testpath}/b"}]}]}
    JSON
    output = shell_output("#{bin}/meshed --config #{testpath}/repos.json --check")
    assert_equal "Configuration OK: example", output.strip
  end
end
