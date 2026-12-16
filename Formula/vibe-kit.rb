class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.2/vibe-0.6.2-aarch64-apple-darwin.tar.gz"
      sha256 "5c92cc355e20a29600dda7837bd91b1d58de2aabdabf9f7ab4e7bb4b2dc8e597"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.2/vibe-0.6.2-x86_64-apple-darwin.tar.gz"
      sha256 "a89a9d21af2788679e0c732c07ebbfb8dd3b95b5d87009db1f5e87432c48e090"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.2/vibe-0.6.2-aarch64-unknown-linux-musl.tar.gz"
      sha256 "f655aac3600331f541219bc3bf0fe7e6e50468d183f23da1aafa4827cd124ce6"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.2/vibe-0.6.2-x86_64-unknown-linux-musl.tar.gz"
      sha256 "6e7e9fdd2166e0bb98c5ec5c6718b40280b8665df7e5b1f297d907d08e028f8f"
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
