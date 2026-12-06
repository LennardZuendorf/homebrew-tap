class ShardsCli < Formula
  desc "Markdown task manager and MCP server for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"
  license :cannot_represent

  depends_on :macos

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.4.0/shards-cli-0.4.0-aarch64-apple-darwin.tar.gz"
      sha256 "08a8928056290278f7a5cefaf00c506412e2539e885d472af4d4429f9e7c95ff"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.4.0/shards-cli-0.4.0-x86_64-apple-darwin.tar.gz"
      sha256 "29fdcb8b5813a6b6a709b6095fd80d2bc55395721af05770db26bfec85b8fe3e"
    end
  end
  conflicts_with "crystal", because: "both install a shards executable"

  def install
    bin.install "bin/shards", "bin/shards-mcp"
    bash_completion.install "completions/shards.bash" => "shards"
    zsh_completion.install "completions/_shards"
    fish_completion.install "completions/shards.fish"
  end

  test do
    assert_equal version.to_s, shell_output("#{bin}/shards --version").strip
    assert_path_exists bin/"shards-mcp"
    (testpath/"config.toml").write <<~TOML
      [core]
      vault_path = "#{testpath}/vault"
    TOML
    mkdir testpath/"vault"
    with_env(SHARDS_CONFIG_PATH: (testpath/"config.toml").to_s) do
      assert_match "notes", shell_output("#{bin}/shards --json status")
    end
  end
end
