class ShardsCli < Formula
  desc "Markdown task manager and MCP server for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"
  license :cannot_represent

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.1/shards-cli-0.7.1-aarch64-apple-darwin.tar.gz"
      sha256 "61b99f5f044439bd6ed920ceed42e33622ce2a8099aa95aaa4767e10080eace6"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.1/shards-cli-0.7.1-x86_64-apple-darwin.tar.gz"
      sha256 "a0fd005f9d384daf8e52779e05b8d46ac433ef6a385ad4d727bbc953a426bdc6"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.1/shards-cli-0.7.1-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "fe71264a6c109a64c8162b4405aa6b8574146734e2d9de0ef787b3e832493adc"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.1/shards-cli-0.7.1-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "cb8dcdac1438e589af720810fe04d4d85cf988019b6ea048e2e9f27244eaedff"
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
