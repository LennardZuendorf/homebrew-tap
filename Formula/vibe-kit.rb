class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.7.1/vibe-0.7.1-aarch64-apple-darwin.tar.gz"
      sha256 "dc703374cd1c92c2cf3a408323fba210120114c790f0c80b61b8d9881999f077"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.7.1/vibe-0.7.1-x86_64-apple-darwin.tar.gz"
      sha256 "4f8f217ee052b2069edd2fc024a9d272c040338b050ad4cb65d8299c430f5a02"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.7.1/vibe-0.7.1-aarch64-unknown-linux-musl.tar.gz"
      sha256 "8c04e1c03857e5eacc3765e2111a1a24913e1311fbb5422637602adf63ab0525"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.7.1/vibe-0.7.1-x86_64-unknown-linux-musl.tar.gz"
      sha256 "c390c3d6004bb5537573091dd6bef22075530bc090ee7f65d1f8629e098032a9"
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
