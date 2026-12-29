# Changelog

## 0.14.0

### Added

- `numbers_update_profile_name`, `numbers_update_profile_photo` and `numbers_remove_profile_photo`:
  change the WhatsApp profile name or photo of a number connected by QR Code, or remove the photo.

## 0.13.0

### Added

- `group_update_photo`, `group_update_description` and `group_update_name`: replace the photo,
  description or name of a group (QR Code numbers).
- `messages_send`: `caption` for direct media sends, and a text `header` with lists and
  carousels.
- `pilot-status update`: updates this install of the CLI, whether it came from `npm i -g` or from
  unzipping the Skill. `--check` only reports; `--rollback` restores the previous version of a
  Skill folder.
- Automatic update: after a command, a global npm install or a Skill folder with a newer version
  available updates itself and says so in one stderr line. It never changes the command's output
  or exit code. With `CI` set or `PILOT_STATUS_NO_AUTO_UPDATE=1` it only warns;
  `PILOT_STATUS_NO_UPDATE_CHECK=1` still turns every check off.
- A Skill update is checked against the sha512 published on npm, and the previous version is kept
  in `~/.config/pilot-status/backups/` (last 3).

### Changed

- The "outdated" line now gives the right instruction for how the CLI was installed.
- The npm package now carries the whole Skill folder (`SKILL.md` and `references/`), not only the
  script.

Versions up to 0.12.0 cannot update themselves: update them by hand once.

## 0.12.0

### Changed

- Every non-read-only command now previews before running and needs `--yes` to execute: the
  gate covers all writes from the MCP catalog annotations (destructive, charge, send, write).
  `numbers_pay`, `messages_forward`, `messages_resend`, `messages_react`, `messages_mark_read`,
  `messages_typing`, `call_permission_request` and `workspace_members_invite` now follow the
  same confirmation rule as the other sends and charges.
- `pilot-status run` and `describe` accept `whatsappNumberId` (sent as
  `x-whatsapp-number-id`), matching the MCP tool arguments; `--number` keeps precedence.
- CLI OAuth login requests the `messages:delete` scope.
- Catalog parity checks compare `METHOD + path` and also dispatch the CLI shortcuts.

### Added

- Inherited from the MCP catalog: `piiMode` and `piiRetentionDays` on `numbers_create` and
  `numbers_settings_update`; `settings`, `branding` and `sendViaWhatsApp` on
  `numbers_remote_pairing`; the full settings block on `numbers_create`;
  `idempotencyKey` on `subscription_extra_numbers_add` and `community_create`;
  `messages_search` query up to 200 characters.
- `numbers_create.linkToApiKey` is documented as a deprecated no-op; `messages_delete`
  documents both 404 codes (`NOT_FOUND`, `MESSAGE_NOT_FOUND`); `inbox_poll` rejects `since`
  together with `cursor`; `billing_checkout` wallet top-up requires a positive `amount`.

## 0.11.0

### Added

- `pilot-status run workspace_webhooks_rotate_bearer`, and `bearerAuth` on
  `workspace_webhooks_create` and `workspace_webhooks_update` (inherited from the MCP catalog). The
  `Authorization: Bearer` token is shown once and needs an https URL.
- `apiKeyAction` when an Admin is limited to some numbers.

### Changed

- New and rotated workspace webhook secrets are `whsec_…`; existing `plwh_…` secrets keep working.

## 0.10.0

### Added

- `pilot-status run labels_list`, `labels_create`, `labels_update`, `labels_delete`,
  `labels_chat_list`, `labels_chat_attach`, `labels_chat_detach`, `labels_message_list`,
  `labels_message_attach` and `labels_message_detach` (inherited from the MCP catalog), for
  WhatsApp-native labels of one number. Every tool takes `--number-id`; reads need `chat:read`,
  writes need `messages:send`; official Meta numbers answer 400 `NOT_SUPPORTED_FOR_META`;
  `labels_delete` is destructive and requires `--yes`.

## 0.9.18

### Changed

- SKILL.md description: colon instead of an em dash before the feature list. No catalog change.

## 0.9.17

### Fixed

- CHANGELOG: the 0.9.16 notes named the internal QR provider; they now say QR numbers only. No
  code or catalog change.

## 0.9.16

### Added

- `pilot-status run group_join`, `community_create` and `community_groups_add` (inherited from
  the MCP catalog): join a group by invite link or code, create a community and add groups to a
  community. QR numbers only; other number types answer `400 FEATURE_NOT_SUPPORTED`.
- `pilot-status run community_groups_remove` (destructive, gated with `--yes`): remove groups
  from a community.

## 0.9.15

### Added

- `pilot-status run numbers_instances_add` (`POST /v1/numbers/{id}/instances`, inherited from the
  MCP catalog): add a connection to a QR number with an optional `--name`; not gated (no `--yes`).
  201 new, 200 `reused: true`; cap 4, never charges per connection.
- `pilot-status run numbers_instances_delete` (`DELETE /v1/numbers/{id}/instances/{instanceId}`,
  confirm-guarded destructive command): preview + confirm token first; needs `--yes`. Pass
  `--confirm-number` (the number's phone in E.164) for a connected connection; the last
  connection is refused with 409 `LAST_CONNECTION`.

## 0.9.14

### Added

- `pilot-status run conversations_update`, `messages_forward`, `messages_pin`, `messages_unpin` and
  `numbers_deleted_list` (inherited from the MCP catalog): archive, pin, mark unread, clear or delete a conversation
  in Pilot Status, forward a message to up to 5 conversations, pin and unpin a message, and list the deleted numbers
  that can still be restored. `conversations_list` gains the archived, pinned, unread, type and search filters.
- `pilot-status run numbers_history_sync`, `numbers_meta_health_check`, `numbers_webhook_verify_token` and
  `numbers_meta_lookup` (inherited from the MCP catalog): request an official number's history again, queue a
  fresh Meta health check, read the webhook verify token again (OWNER, person credential) and check Meta
  credentials before adding a number.

## 0.9.13

### Added

- `pilot-status run phone_lines_rename`, `phone_lines_undo_cancel`, `phone_lines_statement`,
  `phone_lines_billing_outlook`, `phone_lines_billing_charges`, `phone_lines_billing_retry` and
  `phone_lines_billing_keep` (inherited from the MCP catalog): rename a line, undo a scheduled cancellation,
  the ledger by product, the renewal outlook and the line charges (`billing:read`), and the two confirm-token
  money writes (pay unpaid lines; keep some and return the rest) that need `phone_lines:purchase` and
  `billing:write`.

### Changed

- `numbers_get` documents `historyImport.progress` (state and percent).

## 0.9.11

### Fixed

- CHANGELOG: moved the 0.9.10 section above 0.9.9; it had been published below 0.9.7. No code or
  catalog change.

## 0.9.10

### Added

- `pilot-status run numbers_instances_list` (`GET /v1/numbers/{id}/instances`, inherited from the
  MCP catalog): list the connections of a QR number (read-only, not gated).
- `pilot-status run numbers_instances_rename` (`PATCH /v1/numbers/{id}/instances/{instanceId}`):
  rename one connection; not gated (no `--yes`).
- `pilot-status run numbers_connect_abandon` (`POST /v1/numbers/{id}/connect/abandon`,
  confirm-guarded destructive command): preview + confirm token first; needs `--yes`.
- `numbers_remote_pairing` accepts `numberId` (with `provider: "META"`) to re-sign a link for an
  existing Meta placeholder.

## 0.9.9

### Fixed

- CHANGELOG: removed `numbers_resume_sending` from the 0.9.5 section; the command shipped in
  0.9.8. No code or catalog change.

## 0.9.8

### Added

- `pilot-status run numbers_resume_sending` (`POST /v1/numbers/{id}/resume-sending`,
  inherited from the MCP catalog): resume sending from a number whose sending was paused
  (WhatsApp refused messages, e.g. 463 / shadowban; queued messages are held). Releases
  the queue with a paced warm-up so the backlog does not trigger the block again. Safe to
  repeat; not gated (no `--yes`). Returns `{ previousStatus, resumedConnections,
  warmedConnections }`. 404 `NUMBER_NOT_FOUND`; 403 without `numbers:connect` (ADMIN and up).

## 0.9.7

### Fixed

- CHANGELOG: removed `numbers_cloud_api_register` from the 0.9.3 section; the command shipped in
  0.9.6. No code or catalog change.

## 0.9.6

### Added

- `pilot-status run numbers_cloud_api_register` (`POST /v1/numbers/{id}/cloud-api/register`,
  inherited from the MCP catalog): register (or re-register) an official Meta number on the
  WhatsApp Cloud API with its 6-digit two-step-verification PIN (optional; needed when the answer
  is `PIN_MISMATCH`; treat the PIN as a secret). Not gated (no `--yes`): a failed attempt changes
  nothing. Returns `status` (`REGISTERED`, `COEXISTENCE`, `PIN_MISMATCH`, `NOT_VERIFIED`,
  `RATE_LIMITED`, `FAILED`), `message` and `metaCode`. At most 5 attempts per number per hour
  (429 `RATE_LIMITED` with `Retry-After`, shared with the dashboard); 422 `FEATURE_NOT_SUPPORTED`
  for QR numbers, 400 `INVALID_PIN`, 404 `NUMBER_NOT_FOUND`. Needs `numbers:update`.

## 0.9.5

### Added

- Billing read commands, inherited from the MCP catalog (read-only, no `--yes` needed):
  - `pilot-status run billing_card_get` (`GET /v1/billing/card`): the workspace's saved card,
    display fields only (`hasCard`, `shared`, `brand`, `last4`, `expMonth`, `expYear`).
  - `pilot-status run billing_events_list` (`GET /v1/billing/events`): the billing timeline, newest
    first, paginated with `limit` (1-100, default 50) and `cursor`.
  - `pilot-status run billing_invoices_list` (`GET /v1/billing/invoices`): one row per settled
    charge, newest first, paginated with `limit` (1-50, default 20) and `cursor`.
  - `pilot-status run billing_invoice_link_get` (`GET /v1/billing/invoices/{id}/link`): the hosted
    invoice or receipt URL of one invoice from `billing_invoices_list`.
  - `pilot-status run billing_summary_get` (`GET /v1/billing/summary`): monthly spend summary
    (plans, message packages, wallet top-ups and usage, refunds, chargebacks) for the last `months`
    (1-12, default 2).

### Changed

- `pilot-status login` callback pages (success and error shown in the browser) now follow the
  Pilot Status design system and are localized in pt-BR, en and es, chosen from the browser's
  `Accept-Language`.

## 0.9.4

### Added

- `pilot-status run messages_mark_read` (`POST /v1/messages/read`, inherited from the MCP catalog)
  accepts `conversationId` (from `messages_unread` or the conversations list) as an alternative to
  `to`: pass exactly one. Marking read also zeroes the conversation's unread counter, like opening
  it in the dashboard. A `conversationId` outside the key's number answers 404
  `CONVERSATION_NOT_FOUND`; both or neither answer 400 `INVALID_TARGET`.
- `pilot-status run numbers_settings_update` (`PATCH /v1/numbers/{id}`, inherited from the MCP
  catalog) accepts `displayName` to rename the number (non-empty, returned as `name`; 400
  `INVALID_DISPLAY_NAME` when blank). It can be sent alone or together with settings.
- `pilot-status login --code --signup-token ...` tells the user when the contact already had an
  account (`existingAccount: true`): they are signed into it and no new account is created. The
  setup playbook and MCP server instructions describe the same case.

### Changed

- `referral_link_get` / `referral_link_update` descriptions now document each `links[]` entry's
  long `url` (always present) and optional `shortUrl` (the short link to share, omitted when the
  workspace has none).

## 0.9.3

### Added

- `pilot-status run billing_wallet_get` (`GET /v1/billing/wallet`, inherited from the MCP
  catalog): the wallet balance, currency and referral credits. Read-only; needs `billing:read`.
- `pilot-status run billing_wallet_transactions_list` (`GET /v1/billing/wallet/transactions`,
  inherited from the MCP catalog): the wallet ledger newest first, with `--json` arguments
  `limit`, `cursor` and `product`. Read-only; needs `billing:read`.
- `pilot-status run billing_card_get`, `billing_events_list`, `billing_invoices_list`,
  `billing_invoice_link_get` and `billing_summary_get` (`GET /v1/billing/card`, `/events`,
  `/invoices`, `/invoices/{id}/link`, `/summary`, inherited from the MCP catalog): saved card
  display fields, billing timeline, invoices and their document link, and the monthly spend
  summary. Read-only; need `billing:read`.

### Changed

- `pilot-status run subscription_plan_subscribe` (`POST /v1/subscription/plan`, inherited from the
  MCP catalog) now accepts `method` `"wallet"`, `"card"` or `"pix"`: card returns a hosted checkout
  link (or, on an active card subscription, a server-confirmed preview of the prorated upgrade
  charge), Pix (BRL only) returns the copy-and-paste code and QR. Needs `--yes` (moves money).

## 0.9.2

### Added

- `pilot-status run referral_link_get` / `referral_link_update` print each `links[]` entry with
  the optional `shortUrl` (e.g. `https://link.pilotstatus.com.br/<slug>/agentes`) next to the
  long `url` when the workspace has short links enabled; omitted otherwise.
- `pilot-status plan subscribe <plan> --interval month|year --card` returns a Stripe-hosted
  checkout link for the user to open (or, on an active card subscription, prints the server's
  upgrade preview and asks y/N before confirming the prorated charge). `--pix` (BRL only)
  returns the Pix copy-and-paste code and QR for the user to pay. Card data never goes through
  the CLI.
- `pilot-status run subscription_get` (`GET /v1/subscription`, inherited from the MCP catalog):
  the workspace's current plan, status, interval, period, limits, usage, wallet balance,
  saved-card presence and past-due/suspension state. Read-only; needs `billing:read`.
- `referral_link_get` (`pilot-status run referral_link_get`) reads the person's Indique e ganhe
  referral link (current slug and the three landing-page links). `referral_link_update`
  (`pilot-status run referral_link_update --json '{"slug":"..."}'`) changes the slug and needs
  `--yes` (destructive). Both come from the MCP catalog.
- `pilot-status run subscription_cancel` (`POST /v1/subscription/cancel`) and
  `pilot-status run subscription_reactivate` (`DELETE /v1/subscription/cancel`), inherited from
  the MCP catalog: cancel the card subscription at the end of the paid period (server-confirmed
  preview + `--yes`) and undo the cancellation before the period ends (billing write, also
  needs `--yes`). Needs `billing:manage`
  (OWNER) and a key with `billing:write`.

## 0.9.1

### Added

- `pilot-status messages history` shortcut to read one conversation (`messages_history`): `--contact`,
  `--group-id`, `--conversation`, `--from`, `--to`, `--page`, `--page-size` and `--number`. Shown in
  `--help` and the README alongside the `run messages_history --json '{"groupId":"123@g.us"}'` example.
- `Docs for agents: https://docs.pilotstatus.com.br/llms.txt` in `--help`, the Skill text and the README.
- The CLI warns on stderr when the installed version is outdated; the registry check is cached and runs
  at most once a day. Set `PILOT_STATUS_NO_UPDATE_CHECK=1` to opt out.
- `catalogFingerprint` (sha256 of the bundled tool catalog) in the published npm package metadata.

## 0.9.0

⚠️ Breaking: `intent` is now required on checkout (except purpose "add_card").
**Migration:** add `"intent"` to every `run billing_checkout` top-up, e.g. `--json '{"purpose":"wallet_topup","intent":"credits","amount":100}'`.

### Breaking

- **`intent` is required on billing checkout** (released as a minor version; this entry is the notice). `pilot-status run billing_checkout` with
  `purpose: "wallet_topup"` now needs an `intent` argument (`phone_line|plan|extra_number|credits`, what the money is
  for; no default): without it the command fails with `INTENT_REQUIRED` before calling the API, and an unknown value
  is refused as "Invalid arguments" (exit 2). `add_card` buys nothing and keeps it optional. The API answers 400
  `INTENT_REQUIRED` / `INTENT_INVALID` from the deploy on (no deprecation window). **Migration:** add the intent to
  every top-up, e.g.
  `pilot-status run billing_checkout --json '{"purpose":"wallet_topup","intent":"credits","amount":100}' --yes`.

### Added

- `pilot-status plan downgrade <plan> --interval month|year` (`subscription_plan_schedule_downgrade`) schedules a
  lower plan for the end of the paid period (nothing charged now), and `pilot-status plan cancel-downgrade`
  (`subscription_plan_cancel_downgrade`) cancels it. Same server-confirmed flow as `plan subscribe`: the preview is
  shown verbatim and a terminal asks y/N; without a terminal it prints the preview and exits 3; `--yes` confirms.
- Errors of `POST /v1/subscription/plan`: 409 `WALLET_CURRENCY_MISMATCH` carries `walletCurrency` (or `null`) and
  `planCurrency`; 409 `DOWNGRADE_NOT_ALLOWED` carries `scheduleSupported: false` and `availableAt: "period_end"`; 429
  `RATE_LIMITED` is bilingual with `retryAfterSeconds` and a `Retry-After` header (this POST is never retried
  automatically); 503 `TRY_AGAIN` means another purchase with the same key is in progress and nothing was charged.
- Scheduling or cancelling a downgrade is also a sensitive (destructive) operation: a key whose destructive-operations
  policy is `blocked` gets 403 `DESTRUCTIVE_OPERATIONS_BLOCKED` on `POST` / `DELETE /v1/subscription/plan/downgrade`
  (nothing changes). Allow destructive operations on that key to let it schedule or cancel a downgrade.
- Buying a plan counts as a sensitive (destructive) operation: an API key whose destructive-operations policy is
  `blocked` cannot call `POST /v1/subscription/plan` (403 `DESTRUCTIVE_OPERATIONS_BLOCKED`, nothing is charged). Allow destructive
  operations on that key to let it buy a plan.
- `pilot-status plan options` (`subscription_plan_options`): the plans the workspace can switch to and
  whether the wallet can pay each one.
- `pilot-status plan subscribe <plan> --interval month|year --wallet` (`subscription_plan_subscribe`):
  subscribe or upgrade paying from the wallet. It MOVES MONEY: the server answers a preview first; in a
  terminal the CLI shows it and asks y/N, without a terminal it prints `confirmation_text` and exits 3.
  `--yes` pays without asking, only within the key's daily wallet cap. Card data never goes through the
  CLI. The skill text tells agents to show the preview verbatim and never move money without an explicit OK.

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
