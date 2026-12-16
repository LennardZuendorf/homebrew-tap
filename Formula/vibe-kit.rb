class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.2/vibe-0.6.2-aarch64-apple-darwin.tar.gz"
      sha256 "a49220e2175d34f6c9aea2cf76524ff1bd202043eb3267d773d5cfd7f43fcee4"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.2/vibe-0.6.2-x86_64-apple-darwin.tar.gz"
      sha256 "af740b77fe1467d92ab3ced2ea404f84b6636128d8aae420265cdda59ae18fdf"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.2/vibe-0.6.2-aarch64-unknown-linux-musl.tar.gz"
      sha256 "0353c4e42968c55f61d8a04e1950947c6b443b0505792a18cbcab25f93110a82"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.6.2/vibe-0.6.2-x86_64-unknown-linux-musl.tar.gz"
      sha256 "37f346258b61ef6d6a438bfa5f3d1c8f1a54af789d21f29860ee3097792773c8"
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
