# Changelog

## 0.8.1

### Added

- Install with npm: `@pilot-status/cli`. `npm i -g @pilot-status/cli` gives the `pilot-status` command;
  `npx @pilot-status/cli login` runs it without installing. It is the same single-file CLI as the Skill ZIP
  (same version, same commands, no dependencies).

## 0.8.0

### Added

- `group_participants_add` / `_remove` / `_promote` / `_demote` may return, besides `affected`,
  `participants: [{ number, status }]`: the per-number outcome (`added`, `invite_required`, `not_found`,
  `already_member`, `removed`, `not_member`, `promoted`, `demoted`, `failed`). QR numbers only; omitted on
  official numbers.
- `messages_send` takes `mentions` (group sends only): a list of participantIds or phones, max 50,
  on a plain text or direct media send. Write `@<digits>` in the text where the mention should show.
  Not available on official numbers.
- `phone_lines_purchase` takes `acceptTerms`: `true` records that the user accepted the Phone Lines terms of use
  (section 13 of https://pilotstatus.com.br/terms#linhas-telefonicas) with the purchase; omit it to buy as
  before. `false` is refused (`TERMS_NOT_ACCEPTED`, nothing bought). A purchase still being confirmed answers
  `PURCHASE_CONFIRMING`: do not buy it again.

### Changed

- `chatwoot_history_replay` imports the last 180 days by default (90 and 30 still work) and also accepts QR
  numbers where the feature is enabled.
- `groups_create` documents `504 GROUP_CREATE_TIMEOUT` (the group may exist: list before retrying), and the
  participant commands document `409 PARTICIPANT_NOT_IN_GROUP`.

## 0.7.0

- Wallet top-ups and the `wallet.topup_paid` webhook report `provider: "PIX"` for a Pix
  (was `"PAGUE_DEV"`); `method` is unchanged. Provider errors on QR numbers no longer include the raw
  engine body (`details.body` is `null`); official numbers keep Meta's error body.
- Read one conversation: `messages_history` takes `contact`, `groupId` or `conversationId` (only one), and
  `messages_group` takes `groupId`. Messages with media carry a `media.url` that opens without a key, and
  `sizeBytes`; treat the link as private.
- `workspace_whoami` returns the `state` of each number (`OPEN`, `PARTIAL`, `DISCONNECTED`, `SHADOWBAN`)
  and, for a whole-workspace credential that may read billing, `plan`: slots, the cost of the
  next number, the message limit and what blocks sending.
- Pairing code: agents are told to send it alone in its own message, easy to copy.
- New command `messages_delete`: delete a message for everyone on WhatsApp (QR numbers only, up to 48
  hours after sending). It cannot be undone and needs `--yes`. The key needs the permission to delete
  messages, which is off by default.
- Before creating a number, agents tell the person what it costs, from `workspace_whoami` `plan.nextNumber`
  (an estimate, charged when the number first connects).
- An answer that is not JSON (for example an error page in front of the API) is reported as
  `Unexpected answer (HTTP <status>)` instead of being shown raw.

## 0.6.1

- The QR pairing code is described correctly: 8 characters, letters and digits (it said 8 digits).
- The dashboard map (`dashboard_map`) is up to date.

## 0.6.0

- `login --code` now creates the account too: without one it prints `SIGNUP_REQUIRED`, then
  `--signup-token <t> --contact <e-mail or WhatsApp>` and a second code finish it (`--ref` and
  `--utm-source/medium/campaign` are optional). The answers carry the Terms sentence to show.
- An e-mail login of an account with no confirmed WhatsApp prints `WHATSAPP_REQUIRED` and finishes
  with the same `--signup-token` steps.
- `heard-from <option> [--detail <text>]`: how the user heard about Pilot Status (optional, once).
- The Skill logs in by chat first, even for an agent with a browser.
- `login --code --agent-name <name>`: an agent passes its own name, shown to the user in the
  message with the code (`--client` still works). Names posing as Pilot Status, a support team,
  WhatsApp, Meta or Facebook are refused.
- Commands refuse an invalid id before calling the API.

## 0.5.0

- **Login by chat**, for agents and machines with no browser: `pilot-status login --code` sends a
  6-digit code to your WhatsApp or e-mail and stores one profile per workspace. Only a workspace
  ADMIN or OWNER gets a key. Without a terminal it runs in steps (`--identifier`, then `--login-id`
  with the code on stdin, then `--selection-token` and `--workspace` when there are several).
- Chat-login keys last 30 days (`--expires-in-days`, 1 to 90). `pilot-status login --renew` adds up
  to 30 days, never past 90 days from the key's creation. The setup playbook covers this login.
- `pilot-status <command> --help` (or `-h`) prints the help and never runs the command. Before,
  `login --help` started a login.
- `logout` says plainly what it does: a browser login is also revoked; an API key or chat-login key
  is only forgotten on this machine and keeps working until it expires or you revoke it in the
  dashboard.
- New command `dashboard_map`: where things are in the web dashboard (screens, buttons, permissions,
  error messages, in Portuguese, English and Spanish) and the API endpoint or command that does the
  same. It calls no endpoint.
- `messages_group` takes `includeDeleted`: deleted group messages come back with `deletedAt`
  set and `text`/`media` null. Message listings describe `deletedAt`, `forwarded` and
  `internalMessageId` (the same value as the status webhooks' `internalMessageId`).
- `group_info` on QR numbers lists participants as `{ participantId, phone, name, isAdmin,
  isSuperAdmin }`.

## 0.4.1

- `inbox_poll` / `pilot-status inbox`: with a workspace key, name the number with `--number`
  (`whatsappNumberId`, sent as `x-whatsapp-number-id`), or the call answers 403
  `TENANT_SCOPE_NOT_ALLOWED`; with a number key omit it. The tool description no longer says a
  number-scoped key is required.

## 0.4.0

- New command `workspace_whoami`: what the current credential is (workspace, credential kind,
  grant, role and the numbers it can act on), from `GET /v1/whoami`.
- New command `numbers_pairing_code`: a fresh 8-digit pairing code for a QR number with its
  expiry (`expiresInSeconds`); `numbers_connect` also returns the expiry and keeps the same code
  while it is valid. The setup playbook asks the human to be ready before requesting the code.
- Contacts are keyed by `participantId` (bare digits): contact and chat commands accept it
  besides the E.164 phone; the `<id>@lid` form is deprecated.

## 0.3.0

- New command `numbers_wait_connected` and shortcut `numbers wait <id> [--timeout <1-55>]`: waits
  until the number is connected; prints `{ connected, status, waitedSeconds }`.
- `workspace_webhooks_update` takes `targetWhatsappNumberId`: moves a webhook to another live number
  (same id, secret and logs), the fix for a webhook whose number was deleted (`orphaned: true`).
- `messages_send` takes `replyToMessageId` (quote a message, groups too); `messages_typing` takes
  `groupId` (QR numbers only); message listings describe `participantId`.

## 0.2.2

- New shortcut `webhooks logs <webhookId>`: delivery history with `--status failed|success`
  (or `--failed`), `--event`, `--from`/`--to` (ISO 8601, `[from, to)`) and `--limit`. What the
  receiver answered is hidden unless `--show-response`.
- New shortcut `webhooks redeliver <webhookId>`: one log (`--log-id`) or every failed log in
  a window (`--from --to [--event]`, e.g. everything that failed between 10:00 and 12:00).
- `webhooks_redeliver` (and the shortcut) now needs `--yes`: it POSTs events again to your
  receiver and is not idempotent. Without it, it prints a preview and exits 3.
- New commands from the API: `inbox_poll` (shortcut `inbox [--follow]`: what happened on the
  number since a cursor), `messages_search` (shortcut `messages search <text>`),
  `webhooks_redeliver`, and `media_upload` (upload a file once, send it by `mediaId`).
- `webhook_events` filters by `status` (`success`|`failed`, or `failedOnly`), `from` and `to`;
  each log carries `responseBody` (the receiver's answer, cut to 2 KB) and `responseTruncated`.
- Number commands describe the history import status. Messages read through the API may
  carry `isGif` and `editedAt` (printed as the API returns them).
- The `phone_lines_webhooks_*` commands are gone with their routes: use
  `workspace_webhooks_*`.

## Planned

- Short aliases `<group> <action>` for the most used commands (e.g. `messages send`),
  next to `run <tool>`, which stays.

## 0.2.1

- Flow command descriptions no longer name `metaFlowId`, a field no `/v1` response
  carries since 0.2.0: they say "Meta's Flow id (the one WhatsApp Manager shows)".

## 0.2.0

- **Breaking, follows the `/v1` API:** commands print the API response as it comes, and
  several `2xx` responses got smaller (internal fields, constants, URL echoes and derived
  fields removed, e.g. `ok`/`success`/`deleted`, `totalPages` on flows/leads/referrals,
  the `instance` object of number creation, `metaFlowId`/`jsonVersion` on flows,
  `leadgenId`/`pageId`/`source` on leads). Scripts that read those fields must switch
  to the replacements listed in the API changelog. The command descriptions follow the
  new responses (MCP tools 0.6.0).

## 0.1.2

- **182 commands** (was 147): the catalog follows the Pilot Status MCP, which now covers
  every public API endpoint an agent can use. New commands include archiving a chat,
  blocking a contact, phone lines, number API keys, number logout, Flow endpoint and
  preview, Meta Flow sync, message resend and the service window. Run `tools` for the
  full list.
- Endpoints that are browser flows (Embedded Signup, remote pairing, connect pages) or
  Stripe card/payment flows stay out of the catalog on purpose; `pilot-status api`
  still reaches any `/v1` route.

## 0.1.1

- **Sends need confirmation too**: `messages_send`, `stories_send`, `groups_create`,
  `group_participants_add`, `call_initiate` and `call_play` print a preview and exit 3
  without `--yes`, like destructive and paid commands. Unattended jobs (CI/cron) set
  `PILOT_STATUS_ALLOW_SEND=1`; it waives sends only, never destructive or paid commands.
- `tools` and the preview now say why a command needs confirmation (`confirmReason`).

## 0.1.0

- First release: OAuth login (browser, or paste-back without a browser), API key for CI,
  profiles per workspace, one command per public API capability, confirmation before
  destructive or paid actions.
