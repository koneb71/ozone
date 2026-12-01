# Outside agents

Connect external agents (Claude Code or Codex in your terminal, or any OAuth-capable MCP client) to your Ozone environment over MCP to read projects/threads, launch and message threads, and monitor events.

## Quick setup

Open an environment's menu in **Settings → Environments** and choose **Copy MCP URL**. It is the environment's address followed by `/mcp`, over the route this device is connected by.

- **An agent on your own computers** can use `localhost` on the host or any `https` address, such as [Tailscale HTTPS](./remote-access.md#tailscale-https). Signing in needs `https://` or `localhost`, so a plain `http://` LAN or Tailscale address like `http://100.x.y.z:3737` cannot finish it.
- **A hosted agent**, such as a bot running in the cloud, must reach the environment from the internet, so it needs a public `https` address that you set up yourself.
- To also reach other machines through the same connection, enable **Settings → Labs → Linked environments** and [link them](./remote-access.md#link-another-environment).

### Add the server to your agent

- **Claude Code**:
  ```sh
  claude mcp add --transport http ozone https://<environment-address>/mcp
  claude mcp login ozone   # add --no-browser on headless hosts
  ```
- **Codex**:
  ```sh
  codex mcp add ozone --url https://<environment-address>/mcp
  codex mcp login ozone    # add --no-browser on headless hosts
  ```
- **Other OAuth MCP clients**: Add a custom remote MCP server pointing to `https://<environment-address>/mcp` with **OAuth** authentication (no client ID or secret needed).

## Approve access and permissions

The first time an outside agent connects, approve its sign-in page on the environment, with a browser already signed in there or a one-time pairing code from **Settings → Sharing & access** / `ozone auth pairing create`. Only approve a sign-in you just started: for a hosted agent, the access goes to that service and whoever runs it.

- **Read only**: Inspect projects, threads, providers, and models.
- **Supervised → Full access**: Also launch, message, and stop threads up to the granted permission mode. Managing [workflow runs](./workflows.md) or using approval-skipping agent modes requires **Full access** (or your policy's maximum mode).
- Sign-ins last **30 days**; revoke anytime in **Settings → Sharing & access**.

## Available tools and limits

Tools that act as a running Ozone thread (`delegate_task`, `create_threads`, `request_secret`, `html_render`, `preview_*`, `device_*`, `t3_worktree_handoff`) only work for agents running **inside** Ozone.

- Use `t3_thread_launch` + `t3_thread_wait` / `t3_thread_read` to run and follow work.
- Pass `projectId` or `threadId` explicitly (or `allProjects: true` on `t3_thread_list`).
- **MCP Events (`io.modelcontextprotocol/events`)**: Bots can poll, stream, or subscribe via HTTPS webhooks (up to 1-hour leases; latest 1,000 milestones buffered in memory) for turn, approval, PR watch, and workflow events. For local webhook testing, set `OZONE_MCP_WEBHOOK_ALLOWED_HOSTS=localhost,127.0.0.1` on the server.

## Host scripts (`ozone thread`)

On the server machine itself, drive threads directly without OAuth:

```sh
id=$(ozone thread start . "Find why the tests are slow")
ozone thread send "$id" "Now fix it" --wait
ozone thread show "$id"
ozone thread list
```

- Pass `--worktree <base-branch>`, `--title` / `--generate-title`, `--provider <id> --model <slug>`, `--option id=value` (e.g. `reasoningEffort=high` for Codex, `effort=high` for Claude), or `-` to read the prompt from stdin.
- `--wait` prints the reply and exits `1` on failure/stop or `2` when waiting for user input. Add `--json` for structured output including the thread ID.
