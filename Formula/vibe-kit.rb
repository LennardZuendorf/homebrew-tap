class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.4.0/vibe-0.4.0-aarch64-apple-darwin.tar.gz"
      sha256 "7c64b777be794e15554ccb602f07ef8f7d555d6aecb9ef70e3eda42ded975a7e"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.4.0/vibe-0.4.0-x86_64-apple-darwin.tar.gz"
      sha256 "6368ddd0890c94f2163e5ca804c88fe1878a3a3282e4cee1ffd55b9840a0490b"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.4.0/vibe-0.4.0-aarch64-unknown-linux-musl.tar.gz"
      sha256 "de106811e9e5bfd9866511911fdead63d3eb03ddad5f5f6f83bcc81fe47a7312"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.4.0/vibe-0.4.0-x86_64-unknown-linux-musl.tar.gz"
      sha256 "1f83d3c3d2c397e0538c4c19f54633295684b55613fbf1fba209fdcdbfe5013e"
    end
  end

  def install
    bin.install "vibe"
    # Compatibility names: `vibe-spec` and `vibe-flow` are multicall aliases of the
    # same binary, exactly as install.sh creates them beside the installed `vibe`.
    bin.install_symlink "vibe" => "vibe-spec"
    bin.install_symlink "vibe" => "vibe-flow"
    bin.install_symlink "vibe" => "vibekit"
    # The product is Vibe Kit; the command is still `vibe`. This alias keeps the
    # unambiguous name available when another tool also installs `vibe`.
  end

  def caveats
    <<~EOS
      Next, wire vibe into your agents:
        vibe install
        vibe doctor

      The product is Vibe Kit; the command is `vibe`. `vibekit` is a symlink to the
      same binary for when another tool already owns the name `vibe`, and `vibe-spec`
      / `vibe-flow` are kept so existing scripts and hooks keep working.
    EOS
  end

  test do
    assert_match(/^vibe #{Regexp.escape(version.to_s)}$/, shell_output("#{bin}/vibe --version").strip)

    %w[vibe-spec vibe-flow vibekit].each do |name|
      link = bin/name
      assert_predicate link, :symlink?
      assert_equal (bin/"vibe").realpath, link.realpath
    end
  end
end
