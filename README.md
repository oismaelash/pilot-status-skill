# Pilot Status Skill + CLI

An [Agent Skill](https://agentskills.io) and a command-line tool (`pilot-status`) for the
[Pilot Status](https://pilotstatus.com.br) WhatsApp platform. It lets an AI agent (Claude Code,
Claude Desktop / claude.ai, Codex and others) or a person at a terminal do everything the
Pilot Status public API does: send messages and templates, read conversations, manage
numbers, templates, webhooks, media, calls, flows, workspaces and billing.

- **Login with OAuth** in the browser (`pilot-status login`), like the hosted Pilot Status MCP.
  No API key to copy. The token stays on your machine and renews itself.
- **API key** for CI and servers: `PILOT_STATUS_API_KEY`.
- **Every action that changes something (destructive, paid, a send to a third party such as
  messages, templates, stories, groups or calls, or any other write) never runs without
  confirmation**: it prints a preview and stops until you (or your agent, after asking you)
  re-run it with `--yes`. Unattended jobs set
  `PILOT_STATUS_ALLOW_SEND=1` to send without `--yes` (sends only; destructive, paid and other
  writes still need `--yes`).

Requires Node.js 18 or newer. No dependencies: the CLI is a single file.

## Install the CLI (npm)

```bash
npm i -g @pilot-status/cli        # installs the `pilot-status` command
pilot-status login                # opens the browser

npx @pilot-status/cli login       # or run it without installing
npx @pilot-status/cli tools --group messages
```

The npm package `@pilot-status/cli` carries the same files as the Skill ZIP below, with the same
version. Everywhere this README writes `node pilot-status/scripts/pilot-status.mjs`, `pilot-status`
(or `npx @pilot-status/cli`) does the same.

## Install the Skill (ZIP)

Download `pilot-status-skill.zip` from the [latest release](https://github.com/oismaelash/pilot-status-skill/releases/latest).

- **Claude Code**: unzip into `~/.claude/skills/` (you get `~/.claude/skills/pilot-status/SKILL.md`).
- **Claude Desktop / claude.ai**: Settings → Capabilities → Skills → upload the ZIP (code execution must be on).
- **Codex**: unzip into your Codex skills folder (`~/.codex/skills/`).

Then ask the agent something like *"log me in to Pilot Status and list my WhatsApp numbers"*.

## Update

After a command, the CLI updates itself when a newer version exists and says so in one stderr
line. The command's output and exit code never change.

| Installed with | Automatic | By hand |
|---|---|---|
| `npm i -g` | yes | `pilot-status update` |
| Skill folder (ZIP) | yes | `node pilot-status/scripts/pilot-status.mjs update` |
| `npx` | no | `npx -y @pilot-status/cli@latest` |
| a project's `node_modules` | no | `npm i @pilot-status/cli@latest` in the project |

- `update --check` only reports.
- `update --rollback` restores the previous version of a Skill folder, and automatic updates then
  wait for a version newer than the one you left. With npm:
  `npm i -g @pilot-status/cli@<version>`, with automatic updates off.
- `PILOT_STATUS_NO_AUTO_UPDATE=1` only warns (so does `CI`); `PILOT_STATUS_NO_UPDATE_CHECK=1`
  never looks for a new version.
- A Skill update is verified against the sha512 published on npm. The previous folder, including
  any change you made to it, is kept in `~/.config/pilot-status/backups/` (last 3).
- Versions up to 0.12.0 cannot update themselves: update them by hand once.

## Use the CLI directly

```bash
node pilot-status/scripts/pilot-status.mjs login            # opens the browser
node pilot-status/scripts/pilot-status.mjs whoami
node pilot-status/scripts/pilot-status.mjs tools --group messages
node pilot-status/scripts/pilot-status.mjs describe <command>
node pilot-status/scripts/pilot-status.mjs run <command> --json '{"...": "..."}'
```

### Read one conversation (`messages_history`)

```bash
# One of groupId, contact (phone) or conversationId — never more than one
node pilot-status/scripts/pilot-status.mjs messages history --group-id 123@g.us
node pilot-status/scripts/pilot-status.mjs messages history --contact 5511999999999 --from 2026-11-01T00:00:00Z
node pilot-status/scripts/pilot-status.mjs run messages_history --json '{"groupId":"123@g.us"}'
node pilot-status/scripts/pilot-status.mjs describe messages_history
```

### Webhook delivery history and redelivery

```bash
# Delivery attempts of a webhook, filtered by status, event and period ([from, to))
node pilot-status/scripts/pilot-status.mjs webhooks logs wh_1 --failed \
  --from 2026-12-05T10:00:00Z --to 2026-12-05T12:00:00Z --event message.received --limit 50
# Same, with what your receiver answered on each attempt (cut to 2 KB)
node pilot-status/scripts/pilot-status.mjs webhooks logs wh_1 --status failed --show-response

# Send again everything that failed between 10:00 and 12:00 (UTC): previews first, exit 3
node pilot-status/scripts/pilot-status.mjs webhooks redeliver wh_1 \
  --from 2026-12-05T10:00:00Z --to 2026-12-05T12:00:00Z
# ...then, after confirming, the same command with --yes
node pilot-status/scripts/pilot-status.mjs webhooks redeliver wh_1 \
  --from 2026-12-05T10:00:00Z --to 2026-12-05T12:00:00Z --yes
# Or one delivery log
node pilot-status/scripts/pilot-status.mjs webhooks redeliver wh_1 --log-id wl_123 --yes
```

The window is at most 30 days and up to 1000 events per call (`truncated: true`: call again
from a later `--from`). Events delivered successfully later are skipped. The answer is
`{ queued, skipped: { alreadyDelivered, noPayload }, truncated }`; a paused destination
answers `409 WEBHOOK_PAUSED` (reactivate it first).

### Billing and plans

```bash
# Hosted payment link to top up the wallet: intent says what the money is for
# (phone_line, plan, extra_number or credits). Nothing is charged until a person pays.
node pilot-status/scripts/pilot-status.mjs run billing_checkout \
  --json '{"purpose":"wallet_topup","intent":"credits","amount":100}'

# Plans the workspace can switch to, and whether the wallet can pay each
node pilot-status/scripts/pilot-status.mjs plan options
# Schedule a lower plan for the end of the paid period (nothing charged now): preview first, exit 3
node pilot-status/scripts/pilot-status.mjs plan downgrade STARTER --interval month
# ...then, after confirming, the same command with --yes
node pilot-status/scripts/pilot-status.mjs plan downgrade STARTER --interval month --yes
# Cancel the scheduled change
node pilot-status/scripts/pilot-status.mjs plan cancel-downgrade --yes
```

If a downgrade or its cancellation answers `429 RATE_LIMITED` (too many requests), wait the
seconds shown (`retryAfterSeconds`) and run the same command again.

Several workspaces: `login --profile <name>` once per workspace, then `--profile <name>` or
`use <name>`. No browser on the machine: `login --no-browser` and paste back the final URL.

By chat, no browser needed: `login --code` logs in, or creates the account, with a 6-digit code
sent to your WhatsApp or e-mail
(one profile per workspace where you are ADMIN or OWNER; keys last 30 days, `login --renew`
adds up to 30 more, never past 90 days from creation). Only while login by chat is on: otherwise
it answers `503 CHAT_LOGIN_DISABLED`. Agents pass their own name with `--agent-name "Claude Code"`.

Credentials live in the Linux Secret Service when available, otherwise in
`~/.config/pilot-status/credentials.json` (mode 0600). On macOS the Keychain is opt-in with
`PILOT_STATUS_CREDENTIALS=keychain`. `pilot-status logout` revokes the login.

Exit codes: `0` ok · `1` API error · `2` usage · `3` confirmation required · `4` log in again.

## Documentation

- Public API: <https://docs.pilotstatus.com.br>
- Docs for agents (llms.txt): <https://docs.pilotstatus.com.br/llms.txt>
- Every command and its arguments: `references/` in the Skill, or `pilot-status describe <command>`.

## License

MIT. This repository holds the built distribution; it is generated, so pull requests to it
cannot be merged. Report issues here.
