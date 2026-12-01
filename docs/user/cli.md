# CLI reference (`ozone`)

The `ozone` command runs and manages Ozone servers, background services, remote access, threads, workflows, and diagnostics. Run `ozone --help` or `ozone <command> --help` for full flags.

See [Install Ozone](./install.md#command-line) for installation.

## Running and connecting

| Command                        | Description                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `ozone [path]` / `ozone start` | Start a foreground server and open the web app (optionally in a project directory).                          |
| `ozone serve`                  | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`). |
| `ozone app [path]`             | Open a directory as a project/thread in the running desktop app.                                             |
| `ozone up`                     | Interactive setup for access from other devices, plus the background service (`--lan`, `--no-lan`, `--yes`). |
| `ozone status`                 | Show how other devices can reach this host (`--json`).                                                       |
| `ozone pair`                   | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                |

## Background service and updates

| Command                             | Description                                                                                                                                         |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ozone service`                     | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `ozone update [version]`            | Update `ozone` and the service (`--allow-downgrade`, `--yes`).                                                                                      |
| `ozone install` / `ozone uninstall` | Install or remove the `ozone` launcher and background service (keeps `~/.ozone/userdata`).                                                          |

## Threads, projects, and workflows

| Command          | Description                                                                                                                                                                                                      |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ozone thread`   | Script threads on the host (`start`, `send`, `show`, `list`; supports `--wait`, `--json`, `--worktree`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-ozone-thread). |
| `ozone project`  | Manage projects on the host (e.g. `ozone project add <path> --track <folder>`).                                                                                                                                  |
| `ozone workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                           |

## Environments, auth, themes, and policy

| Command             | Description                                                                                                                               |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `ozone environment` | Link or manage peer environments (`ozone environment link <addr> --pairing-code <code> --access <mode>`, `--from <file>`).                |
| `ozone auth`        | Manage pairing codes and sessions (`pairing create/list/revoke`, `session list/revoke/issue`).                                            |
| `ozone theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                       |
| `ozone policy`      | Validate, inspect, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`). |

## Diagnostics and maintenance

| Command               | Description                                                                                              |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| `ozone doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`).                                     |
| `ozone browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser. |
| `ozone trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                           |
