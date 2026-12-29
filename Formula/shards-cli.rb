class ShardsCli < Formula
  desc "Markdown task manager and MCP server for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"
  license :cannot_represent

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.2/shards-cli-0.7.2-aarch64-apple-darwin.tar.gz"
      sha256 "1f60198531098914e99b3d7a65cb57ae3f60d9b9ada3de914408aa6be54b75af"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.2/shards-cli-0.7.2-x86_64-apple-darwin.tar.gz"
      sha256 "39bb82b19d23382ce98a814138132d48d1670ea0f9b1f12555c3dbf9c0b9fc98"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.2/shards-cli-0.7.2-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "dab1d470d13368116969fd81093ad0f3b96c2c075d4426b8cd0ef4800c32ecae"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.7.2/shards-cli-0.7.2-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "e713d8facd4926dfe7b914444233bbdb0aa404b67281a9084d809ad23d0175d7"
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
