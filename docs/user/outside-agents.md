# Outside agents

Connect external agents (Claude Code or Codex in your terminal, ChatGPT, or any OAuth-capable MCP client) to your Cookie Code environment over MCP to read projects/threads, launch and message threads, and monitor events.

## Quick setup

Open the command palette (`Cmd/Ctrl+K`) and run **Use Cookie Code in another app (MCP)** (or open **Settings → Sharing & access**), pick your app, and follow the prompts.

- Cloud assistants (like ChatGPT or Claude) require **Cookie Connect** enabled on the environment.
- To also reach other machines through the same connection, [link them](./remote-access.md#link-another-environment).
- On a headless host, run `cookie-code mcp url` to print the running server's MCP endpoint. Use `cookie-code mcp url --json` to also see whether the URL uses Cookie Connect.
- To copy the raw MCP endpoint (`https://<environment-address>/mcp`) of the machine you are on, use **MCP URL** in **Settings → Sharing & access**: it is the Cookie Connect address when the tunnel is on, otherwise a `localhost` or `https://` address. For a saved remote environment, open its menu in **Settings → Environments → Copy MCP URL**. OAuth requires `https://` or `localhost` (plain `http://` LAN/Tailscale addresses cannot complete OAuth).

### CLI clients and ChatGPT

- **Claude Code**:
  ```sh
  claude mcp add --transport http cookie-code https://<environment-address>/mcp
  claude mcp login cookie-code   # add --no-browser on headless hosts
  ```
- **Codex**:
  ```sh
  codex mcp add cookie-code --url https://<environment-address>/mcp
  codex mcp login cookie-code    # add --no-browser on headless hosts
  ```
- **ChatGPT / other OAuth MCP clients**: Add a custom remote MCP server pointing to `https://<environment-address>/mcp` with **OAuth** authentication (no client ID or secret needed).

## Approve access and permissions

The first time an outside agent connects, approve its sign-in page (via your Cookie Connect account, an already-authorized browser, or a one-time pairing code from **Settings → Sharing & access** / `cookie-code auth pairing create`).

- **Read only**: Inspect projects, threads, providers, and models.
- **Supervised → Full access**: Also launch, message, and stop threads up to the granted permission mode. Managing [workflow runs](./workflows.md) or using approval-skipping agent modes requires **Full access** (or your policy's maximum mode).
- Sign-ins last **30 days**; revoke anytime in **Settings → Sharing & access**.

## Available tools and limits

Tools that act as a running Cookie thread (`delegate_task`, `create_threads`, `request_secret`, `html_render`, `preview_*`, `device_*`, `cookie__worktree_handoff`) only work for agents running **inside** Cookie Code.

- Use `cookie__thread_launch` + `cookie__thread_wait` / `cookie__thread_read` to run and follow work.
- If a launch reply is lost, call `cookie__thread_list` from the same session with the original `clientRequestId`, project and environment. Use `allProjects: true` for Scratch. An empty list can mean the launch is still in flight. Retrying `cookie__thread_launch` can start work if the first request never arrived.
- Pass `projectId` or `threadId` explicitly (or `allProjects: true` on `cookie__thread_list`).
- **MCP Events (`io.modelcontextprotocol/events`)**: Bots can poll, stream, or subscribe via HTTPS webhooks (up to 1-hour leases; latest 1,000 milestones buffered in memory) for turn, approval, guest, PR watch, and workflow events. For local webhook testing, set `COOKIE_CODE_MCP_WEBHOOK_ALLOWED_HOSTS=localhost,127.0.0.1` on the server.

## Host scripts (`cookie-code thread`)

On the server machine itself, drive threads directly without OAuth:

```sh
id=$(cookie-code thread start . "Find why the tests are slow")
cookie-code thread send "$id" "Now fix it" --wait
cookie-code thread send "$id" "Start over: review the diff" --fresh
cookie-code thread show "$id"
cookie-code thread configure "$id" --provider codex --model gpt-5.5
cookie-code thread settle "$id"
cookie-code thread list
```

- Pass `--worktree <base-branch>`, `--title` / `--generate-title`, `--provider <id> --model <slug>`, `--option id=value` (e.g. `reasoningEffort=high` for Codex, `effort=high` for Claude), or `-` to read the prompt from stdin.
- `--wait` prints the reply and exits `1` on failure/stop or `2` when waiting for user input. Add `--json` for structured output including the thread ID.
- `cookie-code thread configure` prints a thread's provider and model. With `--provider` and `--model` (and `--option`), it saves them right away, as the `cookie__thread_configure` tool does. A running turn keeps its model, and the next turn uses the new one. A running turn blocks a provider change.
- To start a fresh provider session in the same thread, pass `--fresh` to `cookie-code thread send`. The composer's `/clear` does not work here: `cookie-code thread send` passes it to the provider as ordinary message text.
- `cookie-code thread list` shows a thread that asked a question as `needs input`. `cookie-code thread send` answers that question instead of queuing a new turn. With `--fresh` it exits with an error until the question is answered.
- `cookie-code thread settle` moves a finished thread out of the active list, as Settle does in the app. A new message brings it back, or run `cookie-code thread unsettle`.
- `cookie-code thread show --json` gives each message `createdBy` (`user`, `agent`, or `system`), `creationSource`, and `senderThreadId`. `creationSource` records how the message reached the thread (`web`, `mobile`, `mcp`, `provider`, or `server`). For messages sent from the composer, the web and desktop apps use `web` and the mobile app uses `mobile`. The Nitro mobile trial uses `mobile` for new chats and `web` for follow-ups. `mcp` covers sends from another thread, an outside agent, or a `cookie-code thread` command. A person's answer to an agent's question can have `creationSource` set to `server`. A `null` `createdBy` or `creationSource` means that detail is unknown. A `null` `senderThreadId` means no thread on this machine is recorded as the sender. A sender on a linked machine is not shown.
