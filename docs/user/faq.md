# FAQ

## Is Ozone a harness?

No. A harness turns an LLM into an agent: it gives the model tools, runs them, and hands the results back. Claude Code and Codex are harnesses with their own interfaces. Ozone uses those harnesses and does not work without at least one installed agent.

Bring your own: Claude Code, Codex, Cursor, Grok Build, OpenCode, Google Antigravity, Kiro, Pi, Muse Code, fx, or any [ACP agent](./providers-acp.md). See [Provider setup](./install.md#providers).

## Can I use Ozone with my Claude Code subscription?

Yes.

## How much does Ozone cost?

Nothing. Ozone is free and open source (MIT). You still pay your provider as you already do. See [Install](./install.md).

## Is Ozone made by T3 Tools?

No. Ozone is an unofficial fork of [T3 Code](https://github.com/pingdotgg/t3code) and is not affiliated with or endorsed by T3 Tools.

## How do I use Ozone remotely?

Your agents run wherever the Ozone server runs: your desktop, a server, a VPS. Run `ozone up` on that machine, then connect from a browser or another desktop app over your local network, Tailscale, or SSH. See [Remote access](./remote-access.md).

## How do I use Ozone on my phone?

Open a pairing link in your phone's browser. The phone is a remote control: your host computer runs the agents and must stay on. See [Remote access](./remote-access.md).

## Can I add a bunch of accounts for one provider?

A separate work or personal account is fine: add another provider instance for it ([Codex](./providers-codex.md#use-multiple-accounts), [Claude](./providers-claude.md#multiple-accounts-and-presets)). Ozone does not switch between accounts on its own. If you manage a larger pool outside Ozone with a [CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI) hub, Ozone can show its pooled limits under Usage ([Connect a hub](./usage.md#connect-a-cliproxyapi-hub)).

## Can I use an API key or OpenRouter instead of a subscription?

Yes. Add another provider instance in **Settings → Providers** with its own environment variables and endpoint (your subscription setup stays untouched). See [OpenRouter for Claude](./providers-claude.md#openrouter-and-local-routers) and [Providers](./install.md#providers).

## Does Ozone support local models?

Not for coding agents: Ozone drives the agents you install. A local OpenAI-compatible server, such as Ollama, can write thread titles and commit messages; see [Text generation models](./text-generation.md).

## Does my code go to Ozone's servers?

No. Your code and prompts go from your machine to your provider (Anthropic, OpenAI, and so on). Ozone collects no usage data.

## Worktrees are eating my disk. How do I clean them up?

Enable automatic cleanup or run **Delete now** in **Settings → Worktrees → Cleanup**. See [Storage cleanup](./project-settings.md#storage-cleanup).

## Is there voice input?

Yes. Choose where to transcribe first. The transcript goes into your draft for review. See [Voice input](./voice-input.md).

## Does it work on Windows, Mac, and Linux?

Yes. Builds are published for Windows x64, macOS on Apple silicon, and Linux x64. See [Install](./install.md).

## Why is my provider not showing up?

Usually the provider CLI is not installed, not signed in, or not on the `PATH` of the **server machine** (especially with version managers). Authenticate on the server machine first (e.g. `codex login` or `claude auth login`) and set **Binary path** in **Settings → Providers** if needed.
