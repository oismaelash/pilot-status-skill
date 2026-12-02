# Changelog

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
