class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.8.0/vibe-0.8.0-aarch64-apple-darwin.tar.gz"
      sha256 "a9d02012f362f42473172a33112d5279f838e51abfa14df4ddd355227ee9da19"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.8.0/vibe-0.8.0-x86_64-apple-darwin.tar.gz"
      sha256 "b8697f86e4cb5c8518e2fd17a53a7f2b7e7435e9a6f812dc56803822b86cea05"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.8.0/vibe-0.8.0-aarch64-unknown-linux-musl.tar.gz"
      sha256 "3d74b3b49f784fd30d1ed3d3fa5cc66a0d764f38cb93b8710ae2465d5515141d"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.8.0/vibe-0.8.0-x86_64-unknown-linux-musl.tar.gz"
      sha256 "10cd8dfa9787dadb8deb4fef987320d8bcaf7189682939202ee8303f5fdcead8"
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
