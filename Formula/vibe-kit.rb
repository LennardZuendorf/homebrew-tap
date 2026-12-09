class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.5.0/vibe-0.5.0-aarch64-apple-darwin.tar.gz"
      sha256 "3b6ee4190abd5a575812ac8924941c6ac79be0afaf4565be5869bb49b536e5eb"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.5.0/vibe-0.5.0-x86_64-apple-darwin.tar.gz"
      sha256 "9fa6bfece804f0e71d6b8bf282235a595bb404637ffb9fc1be72a616dc5e4acb"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.5.0/vibe-0.5.0-aarch64-unknown-linux-musl.tar.gz"
      sha256 "f7851f65fa02d7d64496783154d57b70e543c0f8a3f856e0b382d14db123ad70"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.5.0/vibe-0.5.0-x86_64-unknown-linux-musl.tar.gz"
      sha256 "b19baf8e9c92db96b4ac0653ba80d19538ec11e93ba8fb650ee0716002a35cc3"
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
