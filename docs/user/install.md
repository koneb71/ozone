# Install Ozone

Ozone runs coding agents on your computer (or server) and lets you control them from the desktop app or a browser. Install Ozone on the machine where your agents will run first.

## Requirements

You need at least one installed, authenticated coding agent (provider) before starting a thread. You can launch Ozone first and set up providers from the [Welcome page](./welcome-page.md) or **Settings → Providers**.

## Desktop app

Download a build from [GitHub Releases](https://github.com/koneb71/ozone/releases):

| Platform             | File                 |
| -------------------- | -------------------- |
| macOS, Apple silicon | the `.dmg`           |
| Windows x64          | the `.exe` installer |
| Linux x64            | the `.AppImage`      |

The Mac app is signed and notarized by Apple. The Windows and Linux builds are not signed, so Windows may warn you before the first launch.

- **Linux AppImage**: In the download folder, run `chmod +x ./Ozone.AppImage && ./Ozone.AppImage` with the exact filename you downloaded.

### The `ozone` command

The desktop app bundles `ozone` and sets it up on first launch (manage it anytime under **Settings → About → ozone command**). Use **Add to PATH** if needed, then open a new terminal. If you already have another `ozone`, it stays as it is.

- **Open a folder in the running desktop app**: Run `ozone app` (or `ozone app ../my-project`) from a terminal on the same machine, or drag folders from your file manager onto the desktop sidebar. Browsers do not share folder paths, so in the web app use **Add project** instead.

## Command line

To run Ozone on a machine without the desktop app, such as a server, run the installer. It downloads the release archive for the machine, checks it against the release's checksums and installs the `ozone` command in `~/.local/bin`:

```bash
# macOS / Linux
curl -fsSL https://raw.githubusercontent.com/koneb71/ozone/main/scripts/install.sh | sh
```

```powershell
# Windows (PowerShell)
irm https://raw.githubusercontent.com/koneb71/ozone/main/scripts/install.ps1 | iex
```

Set `OZONE_VERSION=<version>` to pin a version. To install by hand instead, download the `ozone-<version>-<platform>` archive from [GitHub Releases](https://github.com/koneb71/ozone/releases), check it against the release's `SHA256SUMS` file, unpack it, and run `./ozone install` in the unpacked folder. Archives are published for Linux x64, macOS on Apple silicon, and Windows x64.

| Task                          | Command                                                                    |
| ----------------------------- | -------------------------------------------------------------------------- |
| Start server and open web app | `ozone` (or `ozone ./my-project`)                                          |
| Start server without browser  | `ozone serve`                                                              |
| Set up remote access          | `ozone up` ([Remote access](./remote-access.md))                           |
| Run in the background         | `ozone service install` ([Background service](./background-service.md))    |
| Update                        | `ozone update`                                                             |
| Reclaim database space        | `ozone doctor` ([Details](./background-service.md#reclaim-database-space)) |
| Uninstall                     | `ozone uninstall`                                                          |

If `ozone` reports a server is already running, run the `ozone pair` command it names and open the pairing URL, or pass a separate `--base-dir`. Run `ozone --help` for all commands, or see the [CLI reference](./cli.md).

Ozone keeps its data in `~/.ozone`.

## Providers

Open **Settings → Providers**, select the environment, and enable the providers you use. Installation and sign-in always happen on the **environment's machine**, even when you connect from another computer.

| Provider         | Install and authenticate                                                                                                 | Guide                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| **Codex**        | Connect with ChatGPT in Settings, or install [Codex CLI](https://developers.openai.com/codex/cli) and run `codex login`. | [Codex](./providers-codex.md)             |
| **Claude**       | Install [Claude Code](https://claude.com/product/claude-code) and run `claude auth login`.                               | [Claude](./providers-claude.md)           |
| **Cursor**       | Sign in in Settings or install [Cursor CLI](https://cursor.com/cli) and run `agent login`.                               | [Cursor](./cursor.md)                     |
| **Grok Build**   | Install [Grok Build CLI](https://x.ai/cli) and run `grok login`.                                                         | [Grok](./providers-grok.md)               |
| **Antigravity**  | Install managed runtime and sign in with Google in Settings.                                                             | [Antigravity](./providers-antigravity.md) |
| **OpenCode**     | Install [OpenCode](https://opencode.ai) and run `opencode auth login`.                                                   | [OpenCode](./providers-opencode.md)       |
| **Kiro**         | Install [Kiro CLI](https://kiro.dev/docs/cli/) and run `kiro-cli login`.                                                 | [Kiro](./providers-kiro.md)               |
| **Pi**           | Install [Pi](./providers-pi.md) (Node.js 22.19+) and run `pi` → `/login`.                                                | [Pi](./providers-pi.md)                   |
| **Muse Code**    | Install [Muse Code](https://dev.meta.ai/docs/muse-code) and run `muse login`.                                            | [Muse Code](./providers-muse.md)          |
| **fx**           | Install [fx](https://fx.sh) and run `fx login`.                                                                          | [fx](./providers-fx.md)                   |
| **ACP Registry** | Add GitHub Copilot and other agents in **Settings → Providers → Add provider → Show more**.                              | [ACP](./providers-acp.md)                 |

- **Binary path**: If a CLI isn't on the server's `PATH` (common with version managers), set **Binary path** in the provider's settings.
- **Updates**: Click **Update now** on outdated provider cards (supports Homebrew, mise `latest`, npm/pnpm/Yarn/Bun/Volta/Vite+, or the CLI's own updater; update Nix, Chocolatey, or pinned mise installs manually).
- **Multiple instances**: Add extra provider instances for separate accounts, API keys, or custom endpoints (mark secret env vars as sensitive).

### Provider check timeouts

If a working CLI times out during Ozone's readiness check, increase its probe deadline (in milliseconds) in the server's environment (or systemd override / `service.env`) and restart:

```bash
OZONE_CODEX_PROBE_TIMEOUT_MS=60000 OZONE_CLAUDE_PROBE_TIMEOUT_MS=60000 ozone serve
```

| Provider     | Environment variable                  |
| ------------ | ------------------------------------- |
| Codex        | `OZONE_CODEX_PROBE_TIMEOUT_MS`        |
| Claude       | `OZONE_CLAUDE_PROBE_TIMEOUT_MS`       |
| Cursor       | `OZONE_CURSOR_PROBE_TIMEOUT_MS`       |
| Antigravity  | `OZONE_ANTIGRAVITY_PROBE_TIMEOUT_MS`  |
| Grok         | `OZONE_GROK_PROBE_TIMEOUT_MS`         |
| Kiro         | `OZONE_KIRO_PROBE_TIMEOUT_MS`         |
| fx           | `OZONE_FX_PROBE_TIMEOUT_MS`           |
| Pi           | `OZONE_PI_PROBE_TIMEOUT_MS`           |
| Muse Code    | `OZONE_MUSE_PROBE_TIMEOUT_MS`         |
| OpenCode     | `OZONE_OPENCODE_PROBE_TIMEOUT_MS`     |
| ACP Registry | `OZONE_ACP_REGISTRY_PROBE_TIMEOUT_MS` |

## Next steps

- [User guide index](./README.md): overview of how Ozone works.
- [Apps and builds](./apps.md): describe an app and let Ozone build it.
- [Working with threads](./thread-sidebar.md): start tasks and organize parallel work.
- [Permission modes](./permission-modes.md): control when agents ask before acting.
- [Remote access](./remote-access.md): connect from another device.
- [Updating Ozone](./updating.md): keep apps, servers, and providers up to date.
