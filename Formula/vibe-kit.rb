class VibeKit < Formula
  desc "Spec-first workflow kit for coding agents"
  homepage "https://github.com/LennardZuendorf/vibe"
  license "MIT"

  on_macos do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.7.0/vibe-0.7.0-aarch64-apple-darwin.tar.gz"
      sha256 "54050e3dfe519b2664a823652cd63221f12eb0d82f3b4c859ef6f75bb7984aa5"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.7.0/vibe-0.7.0-x86_64-apple-darwin.tar.gz"
      sha256 "e0a7c2f91de72f90e6cf5c5e49662e1a3818cb0dade6f5093d63beb64bc24fdb"
    end
  end

  on_linux do
    on_arm do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.7.0/vibe-0.7.0-aarch64-unknown-linux-musl.tar.gz"
      sha256 "29cfb366e2ee472df880289649aace9e7b1e57ad6ab42f821a08692459ccaab3"
    end

    on_intel do
      url "https://github.com/LennardZuendorf/vibe/releases/download/v0.7.0/vibe-0.7.0-x86_64-unknown-linux-musl.tar.gz"
      sha256 "365f75957141250b91309cc0e094fcba2dd6c6e26174a6822c25b833aca4d7c0"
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
