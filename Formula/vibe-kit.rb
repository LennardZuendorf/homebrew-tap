class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.10.0/vibe-0.10.0-aarch64-apple-darwin.tar.gz"
      sha256 "6a5cf9e0b5a0a1f08b4fae01d49ef0a8fd1cdb8141621a8b85bf23e8be04a600"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.10.0/vibe-0.10.0-x86_64-apple-darwin.tar.gz"
      sha256 "12a20b75161c40260fcab5cc9a04f48080d7b048932e8e343c08fb7caf58dbd7"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.10.0/vibe-0.10.0-aarch64-unknown-linux-musl.tar.gz"
      sha256 "f9e160c82e1a55910ffda2af07afce3e28487620d4419a054105fd025e305343"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.10.0/vibe-0.10.0-x86_64-unknown-linux-musl.tar.gz"
      sha256 "2b9a8c9e1b9c0b08d8d5f2ba3197b433c627b7353aee3dadc2a453d8ddc8f1d8"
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
    # `--version` may carry a build revision suffix ("vibe 0.6.0 (revision abc)"); the version
    # is what this asserts, so match it as a prefix rather than the whole line.
    pattern = /^vibe #{Regexp.escape(version.to_s)}( \(revision [^)]+\))?$/
    assert_match(pattern, shell_output("#{bin}/vibe --version").strip)

    %w[vibe-spec vibe-flow vibekit].each do |name|
      link = bin/name
      assert_predicate link, :symlink?
      assert_equal (bin/"vibe").realpath, link.realpath
    end
  end
end
