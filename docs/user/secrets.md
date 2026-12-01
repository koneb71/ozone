# Secrets

Agents request secrets in a private card instead of chat history, in every build. Ozone can also read credentials from 1Password, so it saves only a reference to them.

> Note: Secret providers are off unless the Ozone server was started with `OZONE_FEATURE_FLAGS=secret_providers`. **Settings → Secrets** and the source picker appear only then. [Connect 1Password](#connect-1password) and [Use secret references](#use-secret-references) describe such a server.

## Connect 1Password

Install and sign in to the [1Password CLI](https://developer.1password.com/docs/cli/) (`op`) on the **Ozone server machine**. On headless or remote servers, use a [1Password service account](./secrets-1password-service-account.md) or [1Password Connect](./secrets-1password-connect.md) so `op` doesn't wait for desktop approval.

1. Open **Settings → Secrets → Add provider** (configured per environment).
2. Enter a name and the 1Password account shorthand, sign-in address (without `https://`), or ID from `op account list`.

## Use secret references

Credential fields in Settings (provider env vars, source control tokens, usage keys, device host tokens) include a source picker: choose **Value** for a literal value or select your 1Password provider and paste a reference like `op://vault/item/field`.

- Click the check button to verify a reference immediately.
- Ozone reads secrets on demand (e.g. when starting a provider). If 1Password is locked, unlock it on the server and click **Refresh** in **Settings → Providers**.
- Removing a secret provider clears fields referencing it in Ozone without touching 1Password.

## When an agent asks for a secret

When an agent calls `request_secret`, Ozone displays a private card in the thread instead of asking you to paste into chat.

- Enter a value (or, on a server with secret providers, pick a 1Password reference) and click **Save securely**, or **Decline**.
- Values never appear in conversation history. For Ozone tools, the secret is passed directly without exposing it to the agent; for shell commands, the card tells you that the value is written to a private temporary file readable by the agent's commands for ~24 hours.
