# Changelog

## 0.2.0 (planned)

- Short aliases `<group> <action>` for the most used commands (e.g. `messages send`),
  next to `run <tool>`, which stays.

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
