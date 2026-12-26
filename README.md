<p align="center">
  <a href="https://github.com/cookiesen77-rgb/cookie-code">
    <img src="./assets/ascii/cookie-mark.svg" width="80" height="80" alt="Cookie Code logo" />
  </a>
</p>

<h1 align="center">Cookie Code</h1>

<p align="center">An unofficial, community fork of T3 Code — a fast desktop and web interface for coding agents.</p>

<p align="center">
  <a href="https://github.com/cookiesen77-rgb/cookie-code/releases/latest"><strong>Download</strong></a> ·
  <a href="https://github.com/cookiesen77-rgb/cookie-code/releases">Releases</a> ·
  <a href="./docs/user/install.md">Docs</a>
</p>

Cookie Code is an independent fork of [T3 Code](https://github.com/pingdotgg/t3code), rebuilt under its own name, branding, and release feed. It runs the coding agents already installed on your computer, wraps them behind one fast local server, and gives them a unified desktop and web interface.

It works with Claude Code, Codex, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, fx, GitHub Copilot, and any [ACP](./docs/user/providers-acp.md) agent. If an agent is set up on your computer, Cookie Code can drive it.

> Cookie Code is **not affiliated with or endorsed by T3 Tools, Inc.** It is an unofficial fork of T3 Code's MIT-licensed source code. See [Trademarks and forks](#trademarks-and-forks).

## What you get

- **Your subscriptions.** Cookie Code does not resell tokens. It drives the agents you are already signed in to.
- **Every agent in one place.** Change models in the middle of a thread. Let one agent hand a task to another.
- **Desktop and web.** One local server; the desktop app and the browser show the same threads.
- **Remote ready.** Run agents on another machine and connect over your local network or Tailscale.
- **Git built in.** Each thread can work in its own worktree. Review the diff, then commit, push, and open a pull request.
- **Fast.** Performance is treated as a feature; a dropped frame is a bug.
- **Open.** Source code is MIT licensed and open to forks under their own branding.

## Install

### Desktop app

Download the latest build for macOS, Windows, or Linux from [Releases](https://github.com/cookiesen77-rgb/cookie-code/releases/latest). Updates are served from this repository's GitHub releases.

### Command line

The installer downloads the `cookie-code` CLI from this repository's GitHub releases:

```bash
curl -fsSL https://raw.githubusercontent.com/cookiesen77-rgb/cookie-code/main/scripts/install.sh | sh
```

On Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/cookiesen77-rgb/cookie-code/main/scripts/install.ps1 | iex
```

Run `cookie-code` to start the server and open the web app. On Linux, `cookie-code` is also available as an AppImage or `.deb` from [Releases](https://github.com/cookiesen77-rgb/cookie-code/releases).

### Sign in to an agent

Cookie Code needs one agent that is installed and signed in. For example, install [Claude Code](https://claude.com/product/claude-code) and run `claude auth login`, or install [Codex CLI](https://developers.openai.com/codex/cli) and run `codex login`.

[Provider setup](./docs/user/install.md#providers) has the steps for each agent. [Install Cookie Code](./docs/user/install.md) covers nightly builds, AppImage, WSL, and package managers.

## Build from source

Requirements: [Vite+](https://viteplus.dev/guide/) (`vp` provides the pinned Node.js version), which is installed with:

```sh
curl -fsSL https://vite.plus | bash
# Windows PowerShell: irm https://vite.plus/ps1 | iex
```

Then clone and run:

```sh
git clone https://github.com/cookiesen77-rgb/cookie-code.git
cd cookie-code
vp i
vp run dev
```

Open the pairing URL printed by the dev runner. To build the desktop app, run `vp run build:desktop`. See the [development runbook](./docs/operations/00_development.md#first-checkout) for more.

Cookie Code stores its data in `~/.cookie-code` by default, separate from any T3 Code installation. Set `COOKIE_CODE_HOME` to use another directory.

## Cookie's other sites

- [pvvvv.cc](https://pvvvv.cc) — Cookie (platform entry, account and API gateway)
- [canvas.pvvvv.cc](https://canvas.pvvvv.cc) — Cookie Canvas (node-based AI generation canvas)
- [chat.pvvvv.cc](https://chat.pvvvv.cc) — Cookie Chat (web-based AI chat)
- [design.pvvvv.cc](https://design.pvvvv.cc) — cookie-ui · interface design guidelines
- [pvvvv.cc/media](https://pvvvv.cc/media) — media assets

## Documentation

- [Install and first run](./docs/user/install.md)
- [Remote access from a phone or another machine](./docs/user/remote-access.md)
- [Permission modes](./docs/user/permission-modes.md)
- [Source control](./docs/user/source-control.md)
- [Connect outside agents over MCP](./docs/user/outside-agents.md)
- [FAQ](./docs/user/faq.md)

[All docs](./docs/README.md) has the full list.

## Contributing

Issues and focused pull requests are welcome in this repository.

- Read [CONTRIBUTING.md](./CONTRIBUTING.md) before you report a bug or open a pull request.
- Build from source with the [development runbook](./docs/operations/00_development.md#first-checkout). The [architecture overview](./docs/internals/01_architecture.md) explains how it works.

## License

The source code in this repository is licensed under the [MIT License](./LICENSE).

Cookie Code is an unofficial fork of T3 Code, which is Copyright (c) T3 Tools, Inc. and contributors and licensed under the MIT License. Modifications in this fork are distributed under the same MIT License.

## Trademarks and forks

The MIT license applies **only to the source code**. It does not grant any rights to T3 Tools, Inc.'s trademarks, branding, or trade dress, including the **T3 Code** name, wordmark, logos, and application icons.

Cookie Code is an unofficial fork and is not affiliated with or endorsed by T3 Tools, Inc. It uses its own name, logo, and application icons.

If you fork, redistribute, or build on T3 Code's source code:

- **Use your own branding.** Replace the T3 Code name, wordmark, logos, and application icons in any public fork, redistributed build, website, package, or app store listing.
- **Be explicitly clear that your project is unofficial.** Do not use the T3 Code name, wordmark, logo, or branding in your own projects without making it unmistakably clear that your project is unofficial and not affiliated with or endorsed by T3 Tools, Inc.

Using the T3 Code name, wordmark, logo, or branding in a way that suggests official status or affiliation is trademark infringement and unlawful. **Any project indicating or implying that it is an official version of T3 Code when it is not will be pursued to the full extent of the law.**

See [TRADEMARK.md](./TRADEMARK.md) for the full trademark and branding policy.
