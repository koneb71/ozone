# Updating Ozone

Ozone clients and servers can run on different machines and must share a compatible orchestration protocol. When a server or provider is behind, the sidebar update button and **Settings → Environments** handle updates.

## Find an update

The desktop app looks for a new release by itself. When one is out, the control at the bottom of the sidebar says **Update to** and the version, then **Restart to update** once it has downloaded. A notice appears once per version, so you see it with the sidebar closed, and **Check for Updates…** in the app's menu offers the download too. Nothing installs or restarts until you say so.

In a browser, Ozone never looks by itself. Open **Settings → About** and press **Check for Updates**; the server that runs Ozone asks GitHub and, when a newer release exists, shows the `ozone update` command to run on that machine.

## Update everything at once

Click the **Update** button at the bottom of the sidebar to update outdated providers, behind servers, and the desktop app in one step.

- Hover to preview what will update; click while running to view per-machine progress or retry failures.
- Confirmation dialogs show which machines are skipped (offline or manual-only) and how many active threads will pause/resume.
- Choose **Later** on the desktop restart countdown to restart when ready.

## Continue threads after restarts

**Settings → Maintenance → Continue threads after restarts** is enabled by default. After an update, crash, or reboot (once Ozone starts again), supported active threads automatically resume—and threads waiting on subagents or monitors are woken and notified that background work stopped.

- Threads waiting for your approval/answer/secret—or archived, snoozed, or settled—are not auto-resumed.
- After 3 consecutive crash recoveries of an unfinished turn, the thread waits for your next message.

## Update a connected server manually

| Situation                           | Action                                                                                                      |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Background service / desktop server | Click **Update server** in **Settings → Environments** (desktop hosts relaunch automatically).              |
| Installed `ozone` CLI               | Run `ozone update <version>` on the host (then `ozone service restart` if you declined the restart prompt). |

Ozone downloads its own releases from GitHub. Providers installed with npm, Homebrew, or pnpm check for updates through those tools on the server's machine, with its registry and proxy settings.

## Update providers

Open **Settings → Providers** and click **Update now** on individual providers or **Update all** across connected environments. Running chats keep using their current CLI until they end; new sessions and model lists refresh automatically. The model catalog itself ships with Ozone and changes only when you update Ozone.

Provider update checks in **Settings → Maintenance** are off by default, so Ozone contacts no provider release server on its own. Turn them on there before refreshing to find newer versions.

## Troubleshooting

- **Version mismatch**: Update whichever side (app or server) the connection notice names.
- **Failed update**: Retry once; confirm you updated the host machine (not just the client) and that only one server owns the data folder.
- **Desktop won't start**: Use the recovery window's **Update** button, install the linked last-working version, or **Copy details** for a bug report.
