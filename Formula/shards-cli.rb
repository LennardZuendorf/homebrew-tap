class ShardsCli < Formula
  desc "Markdown task manager and MCP server for humans and agents"
  homepage "https://github.com/LennardZuendorf/shards"
  license :cannot_represent

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.5.1/shards-cli-0.5.1-aarch64-apple-darwin.tar.gz"
      sha256 "1d5d00bb8c003733877dd2074948a9eb67b0b3a272f876fbfe9ffa9883d619b6"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.5.1/shards-cli-0.5.1-x86_64-apple-darwin.tar.gz"
      sha256 "1ff2758bdf4eb410b2a351ec49bb44dd783d4b14c262fc942c80536572c14531"
    end
  end
  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.5.1/shards-cli-0.5.1-aarch64-unknown-linux-gnu.tar.gz"
      sha256 "9cdf5bcac9c02973ea04fdf02974e08c91f9e1450483f0411bac53f8e57112a0"
    end
    on_intel do
      url "https://github.com/LennardZuendorf/shards/releases/download/v0.5.1/shards-cli-0.5.1-x86_64-unknown-linux-gnu.tar.gz"
      sha256 "386621d29becebcdc7a4ab2678538d3ffeac2243cf88fc232378c7272f57d07c"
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
