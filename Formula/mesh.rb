class Mesh < Formula
  desc "Keep a local Git folder and two remotes in sync"
  homepage "https://github.com/LennardZuendorf/mesh"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.2.0/mesh-0.2.0-aarch64-apple-darwin.tar.gz"
      sha256 "540f125f3741fabdb6796e6d2107a8f34f278a96444a9efe061ecb494994e15f"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.2.0/mesh-0.2.0-x86_64-apple-darwin.tar.gz"
      sha256 "95bcc0decb8aaa235edb3d125c778bb614ac2585d24d9fa43175b422ac5717bf"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.2.0/mesh-0.2.0-aarch64-unknown-linux-musl.tar.gz"
      sha256 "f9c954aa8e8793e3c2d97dedd31ab6a36e80d77a9f7d6a1634fff3bfec56df70"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/mesh/releases/download/v0.2.0/mesh-0.2.0-x86_64-unknown-linux-musl.tar.gz"
      sha256 "d0bbcc05357fc53d5296922a758b0fa7f1940d42df29a89a5dd6ba038f137284"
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
