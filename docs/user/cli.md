# CLI reference (`cookie-code`)

The `cookie-code` command runs and manages Cookie Code servers, background services, remote access, threads, workflows, and diagnostics. Run `cookie-code --help` or `cookie-code <command> --help` for full flags.

See [Install Cookie Code](./install.md#command-line) for installation (`curl -fsSL https://pvvvv.cc/install.sh | sh`, `irm https://pvvvv.cc/install.ps1 | iex`, or `npx cookie-code@latest`).

## Running and connecting

| Command                                    | Description                                                                                                                          |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `cookie-code [path]` / `cookie-code start` | Start a foreground server and open the web app (optionally in a project directory).                                                  |
| `cookie-code serve`                        | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).                         |
| `cookie-code app [path]`                   | Open a directory as a project/thread in the running desktop app.                                                                     |
| `cookie-code up`                           | Interactive setup for remote access (Cookie Connect and/or LAN) plus background service (`--connect`, `--lan`, `--no-lan`, `--yes`). |
| `Cookie Connect`                           | Manage Cookie Connect (`Cookie Connect`, `--for <email>`, `request`, `status`, `login`, `logout`, `link`, `unlink`).                 |
| `cookie-code status`                       | Show how other devices can reach this host (`--json`).                                                                               |
| `cookie-code pair`                         | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                                        |

## Background service and updates

| Command                        | Description                                                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cookie-code service`          | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `cookie-code update [version]` | Update `cookie-code` and the service (`--channel nightly`, `--allow-downgrade`, `--yes`).                                                           |
| `cookie-code install`          | Install this version as the `cookie-code` command. To install the background service, run `cookie-code service install`.                            |
| `cookie-code uninstall`        | Remove the launcher, background service, and downloaded versions (keeps `~/.cookie-code/userdata` and `service.env`).                               |

## Threads, projects, and workflows

| Command                | Description                                                                                                                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cookie-code thread`   | Script threads on the host (`start`, `send`, `show`, `configure`, `settle`, `unsettle`, `list`; supports `--wait`, `--json`, `--worktree`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-cookie-thread). |
| `cookie-code project`  | Manage projects on the host (e.g. `cookie-code project add <path> --track <folder>`).                                                                                                                                                                |
| `cookie-code workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                                                               |

## Environments, auth, themes, and policy

| Command                   | Description                                                                                                                                                                                    |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cookie-code environment` | Name this environment on every device (`cookie-code environment name "Big Box"`, `--reset`), or link peer environments (`link <addr> --pairing-code <code> --access <mode>`, `--from <file>`). |
| `cookie-code auth`        | Manage pairing codes, sessions, and Cookie Connect device approvals (`pairing create`, `session list/revoke/issue`, `connect-device list/approve/revoke`).                                     |
| `cookie-code theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                                                            |
| `cookie-code policy`      | Validate, inspect, sign, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`, `sign`).                                        |

## Diagnostics and maintenance

| Command                     | Description                                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `cookie-code doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`); names a settings file it cannot read. |
| `cookie-code browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser.   |
| `cookie-code browser open`  | Open a URL in the thread's built-in browser or the default browser; Linux terminals use it as `BROWSER`.   |
| `cookie-code trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                             |
| `cookie-code triage`        | Launch Claude Code, Codex, or Antigravity in your terminal with the Cookie triage playbook.                |
| `cookie-code feedback`      | Send or inspect agent feedback reports (`list [--json]`, `--kind`, `--subject`, `--expected`, `--actual`). |
