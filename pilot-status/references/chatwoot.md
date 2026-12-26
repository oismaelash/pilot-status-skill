# chatwoot

Commands of the `chatwoot` group. Run each with `pilot-status run <name> --json '<args>'`.

## `chatwoot_get`

read-only

Get the Chatwoot integration status for the WhatsApp number via GET /v1/chatwoot. Returns status (disconnected\|pending\|connected\|error\|disabled), enabled, inboxId, instanceUrl, accountId, hasToken, channelMode, lastError/lastErrorCode and lastSyncAt (the Chatwoot access token is never returned). Number-scoped API key required. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `chatwoot_connect`

write · **needs --yes after the user confirms**

Connect (or reconnect with new credentials) the WhatsApp number to a Chatwoot account via POST /v1/chatwoot. Validates the credentials against the Chatwoot instance, creates the inbox and starts mirroring. Tip: dry-run the credentials with chatwoot_test first. Returns the integration status (the access token is never returned). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `instanceUrl` | string | yes | Base URL of the Chatwoot instance (e.g. https://app.chatwoot.com) |
| `accountId` | string | yes | Chatwoot account id (numeric string) |
| `userAccessToken` | string | yes | Chatwoot user access token (agent/admin api_access_token) |
| `channelMode` | "auto" \| "api" \| "native" | no | Channel preference: auto (default — always the API mirror inbox, Model A; an integration already on the native inbox keeps it), api (force the mirror inbox), native (Model B: the whatsapp_cloud inbox when eligible; needs a self-hosted Chatwoot with FRONTEND_URL and WHATSAPP_CLOUD_BASE_URL set — Chatwoot Cloud is not supported) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `chatwoot_update`

write · **needs --yes after the user confirms**

Update the WhatsApp number's Chatwoot integration via PATCH /v1/chatwoot (requires an existing connection). Any subset of: enabled (false pauses mirroring without disconnecting), instanceUrl/accountId/userAccessToken (rotating credentials re-runs the full connect and recreates the inbox), action="reconnect" (rebuild the inbox reusing the saved credentials), channelMode (switch inbox mode). Returns the updated status. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `enabled` | boolean \| "true" \| "false" \| "1" \| "0" | no | false = pause mirroring, true = resume |
| `instanceUrl` | string | no | New Chatwoot instance URL |
| `accountId` | string | no | New Chatwoot account id |
| `userAccessToken` | string | no | New Chatwoot access token |
| `action` | string | no | reconnect = rebuild the inbox reusing the saved credentials |
| `channelMode` | "auto" \| "api" \| "native" | no | Channel preference: auto (default — always the API mirror inbox, Model A; an integration already on the native inbox keeps it), api (force the mirror inbox), native (Model B: the whatsapp_cloud inbox when eligible; needs a self-hosted Chatwoot with FRONTEND_URL and WHATSAPP_CLOUD_BASE_URL set — Chatwoot Cloud is not supported) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `chatwoot_disconnect`

write · **needs --yes after the user confirms**

Disconnect the WhatsApp number's Chatwoot integration via DELETE /v1/chatwoot (idempotent). Removes the integration and the native provider webhook; pass deleteInbox=true to ALSO delete the remote Chatwoot inbox. To pause without disconnecting, prefer chatwoot_update with enabled=false. Confirm with the user before calling unless they explicitly asked to disconnect. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `deleteInbox` | boolean \| "true" \| "false" \| "1" \| "0" | no | true = also delete the remote Chatwoot inbox (default false) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `chatwoot_test`

read-only

Dry-run Chatwoot credentials for the WhatsApp number via POST /v1/chatwoot/test WITHOUT creating an inbox or writing anything. Omit userAccessToken to reuse the saved token. Returns { ok, checks: [{ name, ok, status?, detail? }] }. Use before chatwoot_connect. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `instanceUrl` | string | yes | Base URL of the Chatwoot instance |
| `accountId` | string | yes | Chatwoot account id |
| `userAccessToken` | string | no | Chatwoot access token; omit to reuse the saved token |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `chatwoot_history_replay`

write · **needs --yes after the user confirms**

Start (or resume) a replay of this number's already-stored WhatsApp history into its connected Chatwoot inbox — POST /v1/chatwoot/history-sync. For official COEXISTENCE numbers, and for QR numbers where it is enabled (API channel only; 422 otherwise). Messages are posted oldest-first with the original date/time prefixed into the body (Chatwoot does not accept backdated timestamps). Idempotent: re-running only re-posts messages that never landed. Returns the run state. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `windowDays` | 30 \| 90 \| 180 | no | How far back to import, in days: 180 (default), 90 or 30 |
| `markRead` | boolean \| "true" \| "false" \| "1" \| "0" | no | Mark read and resolve the touched conversations when done, to quell the notification burst; on a QR number only the conversations this run opened are resolved (default true) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `chatwoot_history_replay_get`

read-only

Get the current Chatwoot history-replay run state for this number (status/total/done/failed/skippedMedia) — GET /v1/chatwoot/history-sync. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `chatwoot_history_replay_cancel`

write · **needs --yes after the user confirms**

Cancel an in-flight Chatwoot history replay for this number — DELETE /v1/chatwoot/history-sync. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
