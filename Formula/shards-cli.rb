class ShardsCli < Formula
  desc "Markdown task manager and MCP server for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"
  license :cannot_represent

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.0/shards-cli-0.7.0-aarch64-apple-darwin.tar.gz"
      sha256 "32b4e18d7d3760837115a112d8133c7761d6870baaf7b728bc7ee87e1bde6721"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.0/shards-cli-0.7.0-x86_64-apple-darwin.tar.gz"
      sha256 "eaeae1c23e5ab3c706055de786f77c6a0a5b4f68c52a28a15d2358ea6c28dfb0"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.0/shards-cli-0.7.0-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "70bc5bd0ecf3b67d83b16858ca0d20121573828727c97d7572d153753adb6feb"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.0/shards-cli-0.7.0-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "55d459095a2412e3a6854ee8ed866c0dbae4b1f80ecc8f1bed31d3e1069247da"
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
