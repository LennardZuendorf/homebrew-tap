class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.3/vibe-0.6.3-aarch64-apple-darwin.tar.gz"
      sha256 "30d595d3fc2c7e53f768cdb5eacc27bb6eb442c1faebcfdcd5930cb951542a56"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.3/vibe-0.6.3-x86_64-apple-darwin.tar.gz"
      sha256 "1c18e9c63c3306e4ef6ff92130c5990699e5207f6eb80ed0d0c9148b765dd194"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.3/vibe-0.6.3-aarch64-unknown-linux-musl.tar.gz"
      sha256 "9829c80ce684442c8cd234010edaab29e73fa096c1e4596efd1355620ee1db26"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.3/vibe-0.6.3-x86_64-unknown-linux-musl.tar.gz"
      sha256 "5242b36908b11e975bbe90ce25ab98e00e6352fa1fa33e019b5e36bc7bbbe131"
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
