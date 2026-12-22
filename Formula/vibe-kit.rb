class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.9.0/vibe-0.9.0-aarch64-apple-darwin.tar.gz"
      sha256 "5994bbfe1b14c5097e98b3b2f5295b37365b6c489e307f44635fa48cd1b21117"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.9.0/vibe-0.9.0-x86_64-apple-darwin.tar.gz"
      sha256 "6017569e95ecb0329cf71ee9638dfd9941c27778db158f4eca71db0631cbff12"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.9.0/vibe-0.9.0-aarch64-unknown-linux-musl.tar.gz"
      sha256 "8353bca823eaa3126ba65c45b32a9a77914c599acc54a78d2f520e638354b73c"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.9.0/vibe-0.9.0-x86_64-unknown-linux-musl.tar.gz"
      sha256 "1ad53cdea70ac7afa21f6d295708b9c45e0473a5a7f4d2c63512472a4524e6c7"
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
