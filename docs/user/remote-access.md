# Remote access

Drive Ozone from a browser or another desktop app while your agents run on a host computer or server. The host must stay awake and running while you work. Every connection goes straight to your own server, over a network you control: your local network, a tailnet or other VPN, or SSH.

## Set up a host

- **CLI / headless host**: Run `ozone up`. It asks whether other devices on your local network may connect, then runs Ozone as a [background service](./background-service.md). Run it again to change your choice, and check it with `ozone status [--json]`.
- **Desktop host**: Keep the desktop app running with its local environment enabled. Closing its last window stops its local server, so use the [background service](./background-service.md) for unattended access.
- **Scripts**: `ozone up` asks nothing when you name a choice, `--lan` or `--no-lan`; a choice you do not name keeps its setting, and `--yes` takes the defaults. Without a terminal, a needed restart runs without asking and stops running agent turns.

## Pair over a LAN or private network

- **Desktop host**: Enable **Settings → Sharing & access → Network access** (restarts desktop) and create a one-time pairing link.
- **CLI host**: Run `ozone up --lan` (background service) or `ozone serve --lan` (foreground), then run `ozone pair` to generate a QR code / pairing URL (`t3code://pair` opens directly in the desktop app). Open the URL in a browser on the other device, scan the code with a phone, or paste the URL into **Add environment** under **Settings → Environments**.
- **Who can connect**: Ozone then accepts connections from your local network and tailnet, so a pairing code is all that keeps other devices on them out. Use a fresh one-time link for each new device.
- **Session lifetime**: Paired devices stay signed in while active; sessions unused for 30 days must re-pair.

### Reach one machine several ways

A host can have multiple routes (LAN, Tailscale, VPN, public URL, SSH). Ozone automatically learns LAN and Tailscale routes when network access is enabled, connects over the fastest working route, and switches back to higher-priority routes when you return home. Reorder or add routes in **Settings → Environments** (**Add route**). A pairing link for a saved machine is refused when it comes from an address that machine does not have yet; add that address with **Add route** instead.

### Tailscale HTTPS

Join both devices to a tailnet with [MagicDNS and HTTPS certificates](https://tailscale.com/docs/how-to/set-up-https-certificates) enabled (on Linux, grant [operator permission](https://tailscale.com/docs/reference/troubleshooting/linux/linux-operator-permission)).

- **Desktop**: Enable **Settings → Sharing & access → Tailscale HTTPS**.
- **CLI**: Run `ozone serve --tailscale-serve` or `ozone pair --tailscale` (use `--tailscale-serve-port` if 443 is taken; remove with `tailscale serve --https=443 --set-path=/ off`).

### Balance new threads across machines

With 2+ connected machines, enable **Settings → Environments → Load balancing** (per client) to auto-select a host for new threads in shared projects. Set each machine to **Prefer**, **Normal**, **Less often**, or **Manual only**.

## Desktop-managed SSH

In the desktop app, open **Settings → Environments → Add environment → SSH** and enter a host or SSH alias (e.g. `user@example.com`). Ozone downloads its runtime to `~/.ozone/runtime` on the Linux or Apple Silicon macOS host, starts or reuses a server, and manages port forwarding automatically.

- Provider CLIs must be on a non-interactive login shell's `PATH` (check with `ssh user@example.com 'sh -lc "command -v claude codex"'`).
- For 2FA/Duo hosts on macOS/Linux, enable SSH `ControlMaster` in `~/.ssh/config` and open a terminal SSH session first.
- Revoke unused SSH sessions in **Settings → Sharing & access** or `ozone auth session revoke <id>`.

## Browser on a remote environment

Browser tabs belong to the host environment so you and your agents share them from any device.

- **Streaming**: The desktop app shows its own environment's tabs directly. Every other device, and the desktop app for other environments, streams them from the host. Agents keep using them while no device is connected, and `localhost` addresses reach servers on the host.
- **Apps**: An app Ozone runs answers only on its own machine. From another device its preview loads in the host's browser, and **Preview** is not offered when the host has none.
- **Take control**: Click **Take control** before typing into an agent's tab, and release control when done. While you have control, copied text goes to your clipboard, a file picker on the page opens your device's picker, and a finished download is offered for you to save.
- **Local servers**: Ozone lists listening ports from your terminals and agents as `http://localhost:<port>` (set a script's **Preview URL** for HTTPS or subpaths). Disable discovery with `OZONE_PORT_DISCOVERY=0`.
- **Preview tunnel**: Turn it on under **Settings → Sharing & access** on the host to load those local servers in the desktop app on another device, or forward their ports to it, instead of streaming the tab. It is off until you turn it on.

### Browser host setup

The first server browser tab downloads ~120 MB headless Chromium (shared with [HTML renders](./html-renders.md)). On Ubuntu 23.10+ or minimal Linux containers, run the one-time setup command on the host:

```sh
sudo ozone browser setup
```

This installs an AppArmor profile for Chrome's sandbox plus missing libraries and fonts. Never run the Ozone server as root (Chrome's sandbox rejects root); if sandboxing is impossible on your host, set `OZONE_SERVER_BROWSER_SANDBOX=0` in the server environment and restart.

## Link another environment

Link two Ozone machines (beta) so agents on one can launch, message, delegate to, and manage threads on the other.

1. Enable **Settings → Labs → Linked environments** on **both** machines (or `"linkedEnvironmentsEnabled": true` in `userdata/settings.json`).
2. On the source machine, open **Settings → Environments → Linked environments → Link** (or run `ozone environment link <address> --pairing-code <code> --access <mode>`). Use **Link several…** or `--from <file>` for batch linking.
3. Links are one-way (tick **Also link … back** for two-way) and do not chain. Links expire after 30 days of inactivity and can be revoked in **Settings → Sharing & access** or **Forget**.

- **Access boundary**: Agents never get more permissions on the target than the link's access level or their own thread mode. Below Full access, linked agents can only modify threads they started and skip project setup scripts.
- **Delegation**: Agents can target a linked machine with `delegate_task`, or ask you to link an unlinked machine via an in-thread approval card.

## Manage or revoke access

Manage pairing links and active client sessions in **Settings → Sharing & access** or via `ozone auth --help`.

- **Scoped tokens**: Pass `--scope <scope>` (repeatable) to `ozone pair`, `ozone auth pairing create`, or `ozone auth session issue` to restrict permissions (e.g. `orchestration:read`, `source-control:write`, `filesystem:read`, `filesystem:write`, `terminal:operate`, `diagnostics:read`). Without `--scope`, they get every permission, including managing access. Re-pair with a fresh link to change an existing client's scopes.
- Revoking an unused link prevents new pairings; revoke a device's session to remove its existing access.
- Treat pairing URLs and codes as passwords—never paste them into logs or screenshots.

## Desktop app as a remote only

Switch off **Settings → Environments → Local environment** in the desktop app to run with no local server or incoming connections while continuing to drive remote hosts (if a local background service uses the same data folder, **Open in** still works locally).

## Troubleshooting

If SSH reconnecting fails after an app update, retry the launch once. For MCP connections, see [Outside agents](./outside-agents.md).
