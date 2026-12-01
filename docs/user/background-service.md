# Running Ozone in the background

Run Ozone as a background user service on Linux, macOS, or Windows so your host stays reachable without keeping a terminal open.

## Manage the service

Install the `ozone` CLI first ([Command line](./install.md#command-line)), then run these commands on the host machine:

| Task                                    | Command                                                         |
| --------------------------------------- | --------------------------------------------------------------- |
| Set up access from other devices        | `ozone up`                                                      |
| Check how other devices reach it        | `ozone status`                                                  |
| Install and start (or repair)           | `ozone service install`                                         |
| Check status and log path               | `ozone service status`                                          |
| Update to a newer release               | `ozone update`                                                  |
| Restart                                 | `ozone service restart`                                         |
| Stop and remove from startup            | `ozone service uninstall`                                       |
| Remove service, launcher, and downloads | `ozone uninstall` (keeps `~/.ozone/userdata` and `service.env`) |

- Pairing codes are never written to logs; run `ozone pair` or `ozone up` on the host to connect a device.
- `ozone update` downloads the newest release and asks before restarting (pass `--yes` in scripts). Pin a version with `ozone update 0.2.0`, or downgrade with `--allow-downgrade`.

## Local network access

New services bind to localhost only. Run `ozone up --lan` (sets `OZONE_LAN=true` in `service.env`) to listen on LAN and Tailscale addresses so browsers and desktop apps on the same network connect directly, or `ozone up --no-lan` to disable it. Anyone on that network can reach the port (gated by pairing). `OZONE_HOST` overrides `OZONE_LAN`.

## Configure the service environment

Add `KEY=VALUE` entries to `service.env` in the service's data folder (`~/.ozone/service.env` by default). Values are literal (quote spaces or `#`; no shell expansion) and survive installs and updates.

```dotenv
OZONE_PORT=3737
OZONE_HOST=127.0.0.1
```

- `PATH`, `OZONE_HOME`, `T3_BOOT_SERVICE_UNIT`, and `T3_SERVICE_LAUNCHER_CONTEXT` cannot be overridden here.
- Run `ozone service restart` after editing (and `chmod 600 ~/.ozone/service.env` if it holds secrets).

## Platform support

- **Linux**: Requires systemd user services with lingering enabled so Ozone starts at boot and survives logout.
- **macOS**: Starts at login, stops at logout. Keep the Mac logged in and awake for unattended access. If agents can't read Desktop/Documents/Downloads, grant Full Disk Access to the `ozone` path in `~/Library/LaunchAgents/io.github.koneb71.ozone.service.plist`.
- **Windows**: Runs windowless via Task Scheduler (as a task named `ozone`) while signed in and auto-restarts on exit. Lock the screen instead of signing out for unattended access.

## Keep the server responsive under memory pressure (Linux)

On Linux, agents run at lower priority than the server, but heavy memory use can still trigger the OOM killer. Run as your normal user:

```sh
ozone service protect
```

It previews system changes, asks for confirmation and `sudo`, and optionally protects Tailscale and SSH too. Run `ozone service restart` for OOM-killer protection to take effect, or `ozone service protect --undo` to remove it.

## Troubleshooting

Run `ozone service status` on the host to see the log path and health checks:

| Status                                 | Fix                                                                                                                                           |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `linger-disabled`                      | Run `sudo loginctl enable-linger "$(id -un)"` (or `ssh -t your-server '...'`), then retry setup as your normal user. Never run Ozone as root. |
| `linger-unavailable`                   | Check `loginctl show-user "$(id -un)" --property=Linger` and verify `systemd-logind`.                                                         |
| `user-manager-unavailable`             | Run `systemctl --user status` in a login session to verify systemd user support.                                                              |
| `service-disabled` / `service-stopped` | Check the log and `systemctl --user status ozone.service`, then run `ozone service install`.                                                  |
| `restart-pending`                      | Run `ozone service restart` to switch to the newly installed version.                                                                         |

## Reclaim database space

Ozone automatically prunes old internal history while keeping conversations. Older databases that still hold freed space show a **Reclaim** button in **Settings → Maintenance** when at least 1 GiB is reclaimable (pauses the server/agents during repair).

For manually started servers (or CLI use), stop any hand-started server or desktop app and run:

```sh
ozone doctor          # Interactive repair (auto-stops/restarts a background service)
ozone doctor --dry-run
ozone doctor --fix    # Non-interactive recommended repairs
```

- Needs free disk space of ~2× active data size (in `TMPDIR`/`/var/tmp` and beside the database). Large databases can take over an hour.
- If the data folder still holds an older database (`state.sqlite`) next to the current one, `ozone doctor` offers to delete it, but never selects that repair for you, and `--fix` skips it.
