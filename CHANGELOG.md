# Changelog

What changed in each release of Ozone, newest first. Downloads are on the
[releases page](https://github.com/koneb71/ozone/releases).

## Unreleased

### Added

- Delete a snapshot you no longer need from its menu on the Data page. Ozone warns you when it is
  the only copy of data that was deleted.
- Download a snapshot as a `.dump` file from the same menu, from any device you use Ozone on.
- Scheduled backups for a deployed app: every 6 hours, every day or every week, keeping as many
  as you choose. Turn it on under Production on the Data page.
- Ozone can tell you when a deployed app stops answering, and when it is back. Turn it on under
  Availability on the app's Monitoring page.
- Notification channels can also hear outages, recoveries and failed scheduled backups. Choose
  what each one hears from its menu, without entering its address again.
- **Issues.** Read, search, open, comment on and close issues from GitHub, GitLab, Azure DevOps,
  Forgejo and Linear, and link them to threads. Agents work with issues too; workers and
  other subagents do not. Linear is asked only after you connect it.
- **Workflows**, off until you turn them on in Settings, Labs: multi-step jobs you write as files,
  which survive a restart and can wait for your answer.
- A project can cover several repositories, with a worktree of each for a thread.
- Agents can read, open, update and merge pull requests with their own tools. Workers and other
  subagents only read them.
- An outside agent you signed in can be told when a thread finishes or needs you.
- Edit an earlier message and continue from there with Cursor and Antigravity, and choose a backend
  for each fx thread.
- **Preview tunnel**, off until you turn it on under Sharing & access: the desktop app on another
  device can open the host's local servers itself, or forward their ports.
- Read credentials from 1Password, when you start the server with
  `OZONE_FEATURE_FLAGS=secret_providers`. This used to need a build from source.
- Dictate on a Mac with Apple Speech, which runs on the device. It needs macOS 26.
- Save a filter of the pull request list as a view, search settings for a keyboard shortcut to add,
  copy a chat table as HTML, and settle, pin or snooze the current thread from the command palette.

### Changed

- Takes in T3 Code's improvements up to its version 0.1.13 (commit `bc0f04d`).
- Deleting a thread erases its messages, tool output and files from Ozone's database for good. The
  first start of this version also erases the threads you deleted earlier.
- The first start upgrades the database. Copy `~/.ozone/userdata` before it if you may want to go
  back to an earlier version.

### Fixed

- After you delete a deployment, the snapshot of its data stays listed under Data and the
  Deployments page stays open. **Deploy when a build completes** turns off instead of staying on
  where it could not be changed.
- A page that could not load its data says why and offers **Try again**, instead of staying on
  "Loading".
- From another device, a site deployed to the server's own computer shows as an address, not as a
  link that cannot open. **Preview** is offered only where it can show the app.
- Renaming an SSH connection keeps the Ozone server on the remote machine running. It used to
  restart it, which stopped the agents working there.
- **Plan** also applies when you send a message to several models at once.
- The log of requests no longer records the token in an app's deploy URL.
- Many of T3 Code's fixes, among them 34 for security and 40 for lost messages, drafts or files.

## 1.10.0 - 2026-11-20

### Added

- Settings, Servers lists every app Ozone deployed, including deleted apps and places an app ran
  before, with whether it still runs there. **Delete deployment** removes one from this computer or
  a server after saving a snapshot of its data here. Dokploy and hosting-platform deployments are
  listed with a link to the host.
- New web apps and landing pages get four more design skills, so Pick the design can offer looks
  from editorial calm to hard brutalist.

### Changed

- Pick the design offers three directions that each come from a different design skill and show
  your app's first screen in its real fonts, layout and 3D motion. Open one to see it large and step
  through them with the arrow keys. The motion you pick is built into the app, with a still version
  for reduced motion.

## 1.9.0 - 2026-11-19

### Added

- **Pick the design.** Turn it on from Home or an app's Build page. Before the first plan, the agent
  offers three design directions, each drawn as a small first screen in its own colours and fonts.
  Pick one, ask for others, or let the agent choose. Your pick is saved in the app's `DESIGN.md`,
  and later changes follow it.
- New web apps and landing pages come with design and SEO skills for the agents. Every page gets a
  title, a description and link-preview tags.
- A new landing page gets `robots.txt` and a sitemap. Its final check fails when a page is missing a
  title, a description, a single main heading, image descriptions or its place in the sitemap.
- Agents can look up Chrome's guidance for modern HTML and CSS. The search runs on your machine and
  sends nothing out.

### Changed

- The tester also tries a finished app with pages at phone width and in dark and light.

## 1.8.1 - 2026-11-18

### Changed

- A variable for one place, such as a live API key on a server, belongs to one app. Set it on that
  app's Deploy page.

## 1.8.0 - 2026-11-18

### Added

- Variables on a saved server, given to every app deployed there.

## 1.7.2 - 2026-11-18

### Changed

- Approving a plan turns Plan first off, so what you ask next is built straight away.

## 1.7.1 - 2026-11-17

### Fixed

- OpenCode's questions show as a card you answer in the conversation.

## 1.7.0 - 2026-11-16

### Changed

- Takes in T3 Code's improvements up to its commit `4da2bc5`.

## 1.6.1 - 2026-11-16

### Fixed

- Updates come from Ozone's own releases, and the app menus say Ozone.

### Removed

- The nightly and preview update channels.
- Importing threads from T3 Code's first version.

## 1.6.0 - 2026-11-16

### Added

- Questions and plans show as cards in the conversation. **View plan** opens the plan beside it.

## 1.5.0 - 2026-11-16

### Changed

- Plan first runs the agent in its plan mode, where it cannot change files. It asks its questions,
  then shows its plan for you to approve.

## 1.4.2 - 2026-11-16

### Fixed

- Plan first holds for every request, not only the first build.

## 1.4.1 - 2026-11-16

### Fixed

- Only you can start a plan that waits for approval. The agent cannot start it.
- Deploy stays hidden until the app has run.

## 1.4.0 - 2026-11-15

### Added

- Pick the model and the folder for a new app.

### Fixed

- Plan first works with OpenCode.

## 1.3.0 - 2026-11-14

### Changed

- **Breaking:** the environment variables you set are named `OZONE_*` instead of `T3CODE_*`. Rename
  any you use.
- The Mac app is signed and notarized by Apple.
- Deploy is on the app's page, not only in its menu.

## 1.2.1 - 2026-11-14

### Added

- Approve, revise or decline a plan the agent proposes.

## 1.2.0 - 2026-11-14

### Added

- A Plan switch above the message box.

### Changed

- Deploy and updates are easier to find, and the build card folds away.

## 1.1.0 - 2026-11-14

### Added

- Deploy to Railway, Render, Koyeb or Vercel with an account token.
- Create a GitHub repository for an app in one click from its Deploy page.
- A switch to see the plan before anything is built.
- Saved servers in Settings.

### Changed

- Ozone is the name everywhere: the command, the background service, folders on remote machines and
  the docs.

### Removed

- Analytics, and every call to an outside service you did not set up.
- T3 Connect, Clerk sign-in, the hosted relay and the mobile app.

## 1.0.1 - 2026-11-13

### Added

- Save a server once, with a pasted SSH key or a one-time password, and deploy to it.
- Deploy to a Dokploy server.
- Installers for macOS on Apple silicon, Windows and Linux.

## 1.0.0 - 2026-11-13

The first release: describe an app, and Ozone creates it from a template, runs it with Docker
Compose, builds it with coding agents and deploys it.
