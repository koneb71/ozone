# Prompt links

A prompt link opens Ozone with a prefilled draft—useful for keeping a prompt in your notes, or handing one to another device connected to the same server.

Links **never** auto-send or change your permission mode, branch, or worktree. They only open a draft for you to review and send.

## Create a link

- **From the composer**: Open the command palette and choose **Copy prompt link** (or **Copy prompt link with repo and model** on GitHub projects).
- **From a sent message**: Click **Copy prompt link**.
- **By hand**, with your server's address or the desktop app's `t3code://` scheme (URL-encode the prompt, e.g. with `encodeURIComponent`):

```text
http://localhost:3737/new?prompt=Rate%20my%20swearing
http://localhost:3737/new?prompt=Fix%20the%20build&repo=owner/name&provider=codex&model=gpt-5.5
http://localhost:3737/new?pr=owner/name/123&prompt=Fix%20the%20failing%20check
t3code://new?prompt=Fix%20the%20build
```

| Parameter  | Description                                                       |
| ---------- | ----------------------------------------------------------------- |
| `prompt`   | Draft text (up to 8,000 characters). Required unless `pr` is set. |
| `repo`     | GitHub repository (`owner/name` or URL).                          |
| `provider` | Provider ID (e.g. `codex`, `claude`).                             |
| `model`    | Model ID or name for that provider.                               |
| `pr`       | GitHub pull request (`owner/name/123` or URL).                    |

## How links open

A copied link points at your own Ozone server, so it opens only where that address is reachable.

- **No `repo`**: Opens a no-project draft on your last-used machine.
- **`repo`**: Opens in your most recent project for that repo (or offers **Clone** / **Use without project**).
- **`provider` / `model`**: Applied if configured; otherwise falls back to your default with a notice.
- **`pr`**: Opens the thread linked to that PR, or prepares a new worktree draft on the PR branch after you confirm checkout.
- **Thread prompt link** (`http://localhost:3737/<environment>/<thread>?prompt=…`): Prefills that thread's composer (asks before overwriting an existing draft).

Ozone strips invisible characters (such as zero-width and hidden tag characters) and warns you if a prompt contained them.

## Share a thread

**Copy thread** copies a link (`http://localhost:3737/threads/<environment>/<thread>`, with your server's address) that opens the thread and pastes into any composer as a thread chip. Only someone who can reach that server and is paired with it can open it.
