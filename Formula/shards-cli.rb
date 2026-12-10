class ShardsCli < Formula
  desc "Markdown task manager and MCP server for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"
  license :cannot_represent

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.4.1/shards-cli-0.4.1-aarch64-apple-darwin.tar.gz"
      sha256 "246f55d9bea5f16ce684d9192e382a47848b6b657d6f9c1d9c4131166b00e965"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.4.1/shards-cli-0.4.1-x86_64-apple-darwin.tar.gz"
      sha256 "cfe423cf3982cf45a50f91895a05efc1c1fe4d6fd60e8901b812e67ffe31090c"
    end
  end
  on_linux do
    # 0.4.1 has no aarch64-linux build. brew tap loads every formula for every OS/arch, so arm64
    # Linux still needs a URL to load; depends_on arch refuses the install there. The next shards
    # release renders a real aarch64-linux URL and replaces this block.
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.4.1/shards-cli-0.4.1-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "8f6328bb2b78629ba5ed8dc2f2c8f990b38c7e96ba16fdda916811892f201dbb"

      depends_on arch: :x86_64
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.4.1/shards-cli-0.4.1-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "8f6328bb2b78629ba5ed8dc2f2c8f990b38c7e96ba16fdda916811892f201dbb"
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
