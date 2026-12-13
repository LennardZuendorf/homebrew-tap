class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.1/vibe-0.6.1-aarch64-apple-darwin.tar.gz"
      sha256 "649ad2bc7cd821c5dd31adfda62a2f01f432c311825b42b51dc5430cd5a7fa93"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.1/vibe-0.6.1-x86_64-apple-darwin.tar.gz"
      sha256 "de452bf40925f2c869fb18747af929b96fb172b691f3465473b0e15687996c6d"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.1/vibe-0.6.1-aarch64-unknown-linux-musl.tar.gz"
      sha256 "3d541ace0f5c1e900f776123a0c3dffb9ecd2eb94833623337b86b21e1d3ab2b"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.1/vibe-0.6.1-x86_64-unknown-linux-musl.tar.gz"
      sha256 "a57586ffff155b37fc444868acb2f7b8ddc4f53b9c62c888fbcd37f999380bdf"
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
