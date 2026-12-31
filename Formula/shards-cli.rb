class ShardsCli < Formula
  desc "Markdown task manager and MCP server for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"
  license :cannot_represent

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.8.0/shards-cli-0.8.0-aarch64-apple-darwin.tar.gz"
      sha256 "0f7790acc9f9dc10dfc93f27363b865dc3fe5d816be43e8c72c14621f3664194"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.8.0/shards-cli-0.8.0-x86_64-apple-darwin.tar.gz"
      sha256 "bd5465a8b78f4df3e144d837091919912bb316e0d371102278dc2d67c9b3ca32"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.8.0/shards-cli-0.8.0-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "45afbf28013596a8addbc38d9169ca0df768dfb8856677937d3a70802a5b1fbd"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.8.0/shards-cli-0.8.0-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "aa0bfa957a880e1ee6cf86bff4135dd17d69a3215390650dc78ffbcd2983b347"
    end
  end
  conflicts_with "crystal", because: "both install a shards executable"

  def install
    bin.install "bin/shards", "bin/shards-mcp", "bin/shards-daemon"
    bash_completion.install "completions/shards.bash" => "shards"
    zsh_completion.install "completions/_shards"
    fish_completion.install "completions/shards.fish"
  end

  test do
    assert_equal version.to_s, shell_output("#{bin}/shards --version").strip
    assert_path_exists bin/"shards-mcp"
    # The resident core is a public command, not an implementation detail: `shards` finds
    # `shards-daemon` beside itself, so a two-binary formula leaves every one-daemon surface
    # on the in-process fallback notice. `--version` also proves the shipped binary runs.
    assert_path_exists bin/"shards-daemon"
    assert_equal version.to_s, shell_output("#{bin}/shards-daemon --version").strip
    (testpath/"config.toml").write <<~TOML
      [core]
      vault_path = "#{testpath}/vault"
    TOML
    mkdir testpath/"vault"
    # No core-dependent verb here. `brew test` runs in a sandbox: left to spawn, `shards` dies on
    # the state directory (core_spawn); with SHARDS_CORE=off the verb refuses outright
    # (core_unavailable). Neither says anything about the formula, so the test asserts only what
    # a sandbox can show: the installed binaries run and report the packaged version.
  end
end
