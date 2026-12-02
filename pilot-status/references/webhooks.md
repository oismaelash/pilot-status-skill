# webhooks

Commands of the `webhooks` group. Run each with `pilot-status run <name> --json '<args>'`.

## `webhooks_list`

read-only

List the WhatsApp number's webhooks via GET /v1/webhooks. Returns each webhook's id, name, url, events, active flag, lastTriggered, whatsappNumberIds, hasSecret and the delivery circuit status (circuitOpen, circuitOpenedAt, heldCount, droppedCount). The signing secret itself is never returned — it is shown only once, in the webhooks_create response; if it was lost (or the webhook predates 2026-09-15 and has hasSecret=false), webhooks_rotate_secret mints a new one. A webhook with circuitOpen=true is PAUSED by the circuit breaker: resume it with webhooks_reactivate. Pick the relevant webhook id, then call webhook_events to inspect its recent delivery attempts. Number-scoped API key required. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

No arguments.

## `webhook_get`

read-only

Fetch ONE webhook by id via GET /v1/webhooks/{id}. Returns id, name, url, events, active, lastTriggered, whatsappNumberIds, hasSecret and the delivery circuit status (circuitOpen, circuitOpenedAt, circuitSuccessPct, heldCount, droppedCount). The signing secret itself is never returned — it is shown only once, in the webhooks_create response; if it was lost (or the webhook predates 2026-09-15 and has hasSecret=false), webhooks_rotate_secret mints a new one. circuitOpen=true means deliveries are paused: resume them with webhooks_reactivate. Use webhooks_list to find the id. Number-scoped API key required. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |

## `webhooks_create`

write

Create a webhook on the WhatsApp number via POST /v1/webhooks. The webhook is scoped to the key's number (with a tenant/OAuth token pass whatsappNumberId to pick it). `events` picks which event types dispatch to the URL — an empty/omitted list dispatches NOTHING (there is no implicit subscribe-to-all; use webhook event names like message.received, or "*" for every event EXCEPT lead.received); events the number's provider cannot emit are silently dropped. `lead.received` (Meta Lead Ads leads, with the person's name, e-mail and phone) is OPT-IN ONLY: "*" does NOT include it — list "lead.received" by name (alongside "*" if you want both). Changes to a RECEIVED message: message.reaction (data.emoji, null = reaction removed), message.edited (data.text = the new text) and message.deleted (deleted for everyone), each with data.originalMessageId; on official (Meta) numbers message.edited/message.deleted only fire for numbers in coexistence (WhatsApp Business app). Returns the created webhook (id, name, url, events, active, hasSecret) plus `secret`, the HMAC key of the x-pilot-status-signature header, in clear — returned ONLY in this creation response: show it to the user once and tell them to store it now, because no read returns it again. A lost secret is recovered with webhooks_rotate_secret, which mints a new one. Not idempotent: each call creates another webhook. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `url` | string | yes | HTTPS endpoint that will receive the event payloads |
| `name` | string | no | Display name (defaults to the URL hostname) |
| `events` | string[] | no | Event types to subscribe to (e.g. ["message.received"], ["message.reaction", "message.edited", "message.deleted"]); "*" = every event except lead.received, which must be listed by name. Empty = dispatches nothing |

## `webhooks_update`

write · **needs --yes after the user confirms**

Update a webhook via PATCH /v1/webhooks/{id}. Any subset of: name, url, active (false pauses delivery without deleting), events (REPLACES the full subscription list — empty array = dispatches nothing, "*" = every event except lead.received; events the number's provider cannot emit are silently dropped). `lead.received` (Meta Lead Ads leads, with the person's name, e-mail and phone) is OPT-IN ONLY: "*" does NOT include it — list "lead.received" by name (alongside "*" if you want both). Changes to a RECEIVED message: message.reaction (data.emoji, null = reaction removed), message.edited (data.text = the new text) and message.deleted (deleted for everyone), each with data.originalMessageId; on official (Meta) numbers message.edited/message.deleted only fire for numbers in coexistence (WhatsApp Business app). The webhook's WhatsApp number cannot be changed — delete and recreate instead. Returns the updated webhook (secret never returned). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
| `name` | string | no | New display name |
| `url` | string | no | New endpoint URL |
| `active` | boolean \| "true" \| "false" \| "1" \| "0" | no | false = pause deliveries, true = resume |
| `events` | string[] | no | Full replacement list of event subscriptions (e.g. ["message.received"], ["message.reaction", "message.edited", "message.deleted"]); "*" = every event except lead.received, which must be listed by name |

## `webhooks_delete`

write · **needs --yes after the user confirms**

PERMANENTLY delete a webhook via DELETE /v1/webhooks/{id}. Irreversible: the subscription and its delivery logs are removed (the endpoint simply stops receiving events; nothing is sent to it). To pause deliveries without losing the webhook, prefer webhooks_update with active=false. Confirm with the user before calling unless they explicitly asked to delete. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |

## `webhook_events`

read-only

Return recent delivery events (received attempts) for one webhook via GET /v1/webhooks/{id}/logs. Each event has event, status (SUCCESS\|FAILED), statusCode, payload, response, durationMs, and createdAt. Use webhooks_list first to find the id. Number-scoped API key required. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
| `limit` | integer | no | Max events to return (1–50) |
| `event` | string | no | Filter to a single event type |

## `webhooks_rotate_secret`

write · **needs --yes after the user confirms**

Mint a NEW signing secret for a webhook via POST /v1/webhooks/{id}/rotate-secret. Returns { secret } — the secret (HMAC key of the x-pilot-status-signature header) is in clear and is shown ONLY in this response: show it to the user once and tell them to store it right away, because no read ever returns it. ROTATION IS IMMEDIATE AND HAS NO OVERLAP WINDOW: the old secret stops verifying the moment this returns (deliveries already in flight may still be signed with it), so the receiver must switch to the new value at once — accept both for a short window on the receiving side, or rotate when the number is quiet. This is also the ONLY way to obtain a secret for a webhook created before 2026-09-15 (hasSecret=false, deliveries go unsigned until a secret is minted) and the only way to recover a lost or leaked secret. Each call replaces the secret again — not idempotent. Needs webhooks:manage (ADMIN or OWNER). A webhook not visible to the credential is 404 WEBHOOK_NOT_FOUND. Confirm with the user before calling unless they explicitly asked to rotate. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |

## `webhooks_reactivate`

write

Resume deliveries to a webhook PAUSED by the circuit breaker via POST /v1/webhooks/{id}/reactivate (no body). The breaker opens when a destination keeps failing (success rate at or below 20% over the recent deliveries) and then holds new events instead of sending them — webhooks_list and the single-webhook read show it as circuitOpen=true, with heldCount (events retained, kept up to 48h) and droppedCount (events lost because retention was full). Reactivating closes the circuit and releases the held events in order, paced, so fix the receiving endpoint FIRST or it will trip again. This is not webhooks_update active=true: `active` is the user's own on/off switch, the circuit is the automatic pause. Returns { released, stillHeld, circuitOpen, circuitOpenedAt, circuitSuccessPct, heldCount, droppedCount }: `released` events were brought forward now; `stillHeld` ones (beyond the first 1000) leave on their own hourly retry. Idempotent: on a webhook that is already delivering it returns 200 with released: 0. Needs webhooks:manage (ADMIN or OWNER). A webhook not visible to the credential is 404 WEBHOOK_NOT_FOUND. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
