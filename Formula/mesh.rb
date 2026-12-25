class Mesh < Formula
  desc "Keep a local Git folder and two remotes in sync"
  homepage "https://github.com/LennardZuendorf/mesh"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.2.1/mesh-0.2.1-aarch64-apple-darwin.tar.gz"
      sha256 "962fc829192cd20263d639e819df5d83a0b97157950999cbe1a33e252f51d7a8"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.2.1/mesh-0.2.1-x86_64-apple-darwin.tar.gz"
      sha256 "f5f3c2e3be076ce297e8e75f2a39ead28bd40881174e079a751375da5353e81d"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.2.1/mesh-0.2.1-aarch64-unknown-linux-musl.tar.gz"
      sha256 "9d825fbd140acf12f89ed06bd5bae12af052fa62d5602230f792cb70acac60b6"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.2.1/mesh-0.2.1-x86_64-unknown-linux-musl.tar.gz"
      sha256 "a06ec739b236b9a8ae4b0fa568d27ab8814208959db980f7b3503a049b462572"
    end
  end

  def install
    bin.install "meshed"
  end

  def caveats
    <<~EOS
      Running meshed without a mode syncs every configured repository: it fetches,
      commits, merges and pushes. Validate a configuration first:
        meshed --config PATH --check
    EOS
  end

  test do
    assert_equal "meshed #{version}", shell_output("#{bin}/meshed --version").strip
    (testpath/"repos.json").write <<~JSON
      {"version":1,"repos":[{"id":"example","path":"#{testpath}/work","branch":"main",
      "commitMessage":"chore: save","remotes":[{"name":"origin","url":"#{testpath}/a"},
      {"name":"mirror","url":"#{testpath}/b"}]}]}
    JSON
    output = shell_output("#{bin}/meshed --config #{testpath}/repos.json --check")
    assert_equal "Configuration OK: example", output.strip
  end
end
