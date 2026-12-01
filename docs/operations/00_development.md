# Development

## First checkout

Install `vp` as the [root README](../../README.md#run-from-source) shows. It provides the Node version pinned in `package.json`.

On Windows, clone with long paths enabled so `.repos/` checks out cleanly:

```powershell
git clone -c core.longpaths=true https://github.com/koneb71/ozone.git
```

From the repository root:

```sh
vp i
vp run dev
```

Open the pairing URL printed by the dev runner (the bare origin does not authenticate a new browser). Prefer a container? See [Dev container](./01_devcontainer.md).

## Running dev servers

- `vp run dev` (server + web), `vp run dev:desktop` (Electron), `vp run dev:server`, `vp run dev:web`.
- Pass flags directly after the task name (e.g. `vp run dev --home-dir /tmp/ozone-dev`, `--browser`).
- **State and ports:** Linked worktrees default to `<worktree>/.t3/userdata` (outranking `OZONE_HOME`) and seed on first start from a read-only snapshot of `~/.ozone/userdata/statev2.sqlite` when it exists and is at most 500 MiB (`--no-seed` or `OZONE_DEV_SEED=0` skips; `vp run migrate-dev-db` refreshes manually, with dev stopped). Plain clones and the main checkout keep dev state in `~/.ozone/dev`, beside an installed Ozone's `~/.ozone/userdata` and separate from it. An explicit `--home-dir` wins everywhere, and in the main checkout `OZONE_HOME` counts as explicit too: state then goes to `<OZONE_HOME>/userdata`, so do not point it at `~/.ozone`. Never point a dev server at `~/.ozone/userdata`. See [test data](../../AGENTS.md#test-data). Read actual ports from `[dev-runner]` output (`OZONE_PORT_OFFSET` / `OZONE_DEV_INSTANCE` override).
- **Resource monitor:** First start builds `native/resource-monitor` via Cargo when missing; without Rust, dev starts with a warning and no process telemetry.
- **Sharing:** `vp run dev --share` exposes the web port over Tailscale and prints a pairing URL. Add `--built` to serve `apps/web/dist` via `vp build --watch` (no HMR, faster over slow links). Never set `VITE_HTTP_URL` or `VITE_WS_URL` in dev—Vite proxies `/api` and `/ws` single-origin.
- **Stopping with the thread:** Import the **Dev** action from `t3.json` in the project's settings and start it from the action menu or its keybinding. Its `stopOnSettle` option lets Ozone stop the dev stack when the thread settles. `vp run dev` in an agent's own shell is not part of this lifecycle.
- **Startup profiling:** `vp run profile:startup` captures the first 20 s of Node processes under `.t3/startup-profiles/<timestamp>`.

### Replay provider

`vp run dev` registers `Replay (dev)` ([dev-replay-agent.ts](../../apps/server/scripts/dev-replay-agent.ts)), a local ACP agent that streams recorded transcripts without calling a paid model. Add scenarios under `SCENARIOS` pointing at a generic ACP fixture (`registry_transcript.ndjson`) or a file in `apps/server/scripts/dev-replay`.

### Reusable dev credential

Only use this on a hostname where you trust every service (browsers share cookies across ports on the same hostname). Generate one secret once and put it in the main checkout's gitignored `.env` (which `t3.json` links into worktrees):

```sh
openssl rand -hex 32
# Add to .env: OZONE_DEV_AUTH_TOKEN=<value>
```

Restart `vp run dev --share` and open its printed pairing URL once per browser profile. Never commit or publish the token or startup URLs. Desktop and non-dev servers ignore it; see [environment auth](../internals/04_environment-auth.md#reusable-dev-credential).

## Checks

- `vp run check:changed` — CI's fast checks for your branch (format, lint, knip, affected typechecks, nearby tests, and React Compiler coverage).
- Focused iteration: `vp test run <files>`, `vp lint <files>`, `vp run --filter <pkg> typecheck`, `vp run knip:check`.
- `apps/web` uses real Chromium (`*.browser.test.{ts,tsx}`) for DOM/React tests (no jsdom) and Node for `*.test.ts`.
- Typechecking uses `effect-tsgo tsrs --noEmit` (`@effect/tsgo`), not `typescript`. On Windows, open the workspace through WSL for VS Code's `.vscode/tsdk/tsgo`.

- CI runs the whole web suite on every change. For the server, the desktop app, the packages, the scripts and the Rust crates, a pull request runs the tests it can affect and a push to `main` runs all of them. [ci-changes.cjs](../../.github/scripts/ci-changes.cjs) decides which, and [ozone-ci.yml](../../.github/workflows/ozone-ci.yml) says what CI runs.

## Desktop artifacts

Unsigned local builds write to `release/`:

```sh
vp run dist:desktop:dmg
vp run dist:desktop:linux
vp run dist:desktop:win
# Linux ARM64: vp run dist:desktop:artifact --platform linux --target AppImage --arch arm64
```

Run `vp run dist:desktop:artifact --help` for `--arch`, `--signed`, and `--keep-stage`. Pushing a tag builds and signs what people install; see [Release](./03_release.md).

### Linux AppImage prerequisites

Build on Linux (the browser-secret helper links against `libsecret`). Install Rust 1.95 or newer (`rustup`, stable toolchain, as the release workflow does), C/C++ build tools, `libsecret` dev headers, `pkg-config`, ImageMagick, and Electron runtime libs (`gtk3`, `nss`, `alsa`, `gbm`):

```sh
# Ubuntu 24.04 / Debian 13 (on 22.04/Debian 12 use libgtk-3-0 and libasound2)
sudo apt-get install build-essential libsecret-1-dev pkg-config imagemagick libgtk-3-0t64 libnss3 libasound2t64 libgbm1

# Fedora
sudo dnf install gcc gcc-c++ make libsecret-devel pkgconf-pkg-config ImageMagick gtk3 nss alsa-lib mesa-libgbm

# Arch
sudo pacman -S base-devel libsecret pkgconf imagemagick gtk3 nss alsa-lib mesa
```

### macOS DMG prerequisites

Install Xcode Command Line Tools (`xcode-select --install`) and Rust. For cross-arch/universal builds:

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
```

### Windows installer prerequisites

Install Rust, Python 3, and Visual Studio Build Tools (**Desktop development with C++**, Windows SDK, MSVC build tools, Spectre-mitigated libraries), then add the Rust target:

```powershell
rustup target add x86_64-pc-windows-msvc   # or aarch64-pc-windows-msvc
```

NSIS is downloaded by electron-builder. A Windows app that runs the server inside WSL also needs the Linux command-line archive, passed as `--wsl-runtime`.
