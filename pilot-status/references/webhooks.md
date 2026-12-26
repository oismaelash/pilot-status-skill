# webhooks

Commands of the `webhooks` group. Run each with `pilot-status run <name> --json '<args>'`.

## `webhooks_list`

read-only

List the WhatsApp number's webhooks via GET /v1/webhooks. Returns each webhook's id, name, url, events, active flag, lastTriggered, whatsappNumberIds, hasSecret, hasBearerToken and the delivery circuit status (circuitOpen, circuitOpenedAt, heldCount, droppedCount). The signing secret itself is never returned — it is shown only once, in the webhooks_create response; if it was lost (or the webhook predates 2026-09-15 and has hasSecret=false), webhooks_rotate_secret mints a new one. The Authorization: Bearer token is never returned either: hasBearerToken only says whether one is configured; webhooks_rotate_bearer rotates it. A webhook with circuitOpen=true is PAUSED by the circuit breaker: resume it with webhooks_reactivate. Pick the relevant webhook id, then call webhook_events to inspect its recent delivery attempts. Number-scoped API key required. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `webhook_get`

read-only

Fetch ONE webhook by id via GET /v1/webhooks/{id}. Returns id, name, url, events, active, lastTriggered, whatsappNumberIds, hasSecret, hasBearerToken and the delivery circuit status (circuitOpen, circuitOpenedAt, circuitSuccessPct, heldCount, droppedCount). The signing secret itself is never returned — it is shown only once, in the webhooks_create response; if it was lost (or the webhook predates 2026-09-15 and has hasSecret=false), webhooks_rotate_secret mints a new one. The Authorization: Bearer token is never returned either: hasBearerToken only says whether one is configured; webhooks_rotate_bearer rotates it. circuitOpen=true means deliveries are paused: resume them with webhooks_reactivate. Use webhooks_list to find the id. Number-scoped API key required. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `webhooks_create`

write · **needs --yes after the user confirms**

Create a webhook on the WhatsApp number via POST /v1/webhooks. The webhook is scoped to the key's number (with a tenant/OAuth token pass whatsappNumberId to pick it). `events` picks which event types dispatch to the URL — an empty/omitted list dispatches NOTHING (there is no implicit subscribe-to-all; use webhook event names like message.received, or "*" for every event); events the number's provider cannot emit are silently dropped. `lead.received` (Meta Lead Ads leads, with the person's name, e-mail and phone) is included in "*"; listing it by name also works. Changes to a RECEIVED message: message.reaction (data.emoji, null = reaction removed), message.edited (data.text = the new text) and message.deleted (deleted for everyone), each with data.originalMessageId; on official (Meta) numbers message.edited/message.deleted only fire for numbers in coexistence (WhatsApp Business app). In a group they also carry the author as data.participantId (opaque, stable), data.participantPhone and data.participantName (each optional), the same participantId message.group carries. Every message event also carries data.participantId (the contact's opaque id, bare digits) when known; a `from` of the form `<id>@lid` is deprecated — key contacts by participantId instead. Returns the created webhook (id, name, url, events, active, hasSecret, hasBearerToken) plus `secret`, the HMAC key of the x-pilot-status-signature header, in clear — returned ONLY in this creation response: show it to the user once and tell them to store it now, because no read returns it again. A lost secret is recovered with webhooks_rotate_secret, which mints a new one. bearerAuth=true also mints an Authorization: Bearer token (pswh_…) returned once as `bearerToken`; the URL must be https (400 WEBHOOK_HTTPS_REQUIRED), and no read returns the token — rotate it with webhooks_rotate_bearer. Not idempotent: each call creates another webhook. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `url` | string | yes | HTTPS endpoint that will receive the event payloads |
| `name` | string | no | Display name (defaults to the URL hostname) |
| `events` | string[] | no | Event types to subscribe to (e.g. ["message.received"], ["message.reaction", "message.edited", "message.deleted"]); "*" = every event, lead.received included. Empty = dispatches nothing |
| `bearerAuth` | boolean \| "true" \| "false" \| "1" \| "0" | no | true = mint an Authorization: Bearer token (pswh_…) returned once as bearerToken; requires an https URL (400 WEBHOOK_HTTPS_REQUIRED); false/omitted = no token |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `webhooks_update`

write · **needs --yes after the user confirms**

Update a webhook via PATCH /v1/webhooks/{id}. Any subset of: name, url, active (false pauses delivery without deleting), events (REPLACES the full subscription list — empty array = dispatches nothing, "*" = every event; events the number's provider cannot emit are silently dropped). `lead.received` (Meta Lead Ads leads, with the person's name, e-mail and phone) is included in "*"; listing it by name also works. Changes to a RECEIVED message: message.reaction (data.emoji, null = reaction removed), message.edited (data.text = the new text) and message.deleted (deleted for everyone), each with data.originalMessageId; on official (Meta) numbers message.edited/message.deleted only fire for numbers in coexistence (WhatsApp Business app). In a group they also carry the author as data.participantId (opaque, stable), data.participantPhone and data.participantName (each optional), the same participantId message.group carries. Every message event also carries data.participantId (the contact's opaque id, bare digits) when known; a `from` of the form `<id>@lid` is deprecated — key contacts by participantId instead. targetWhatsappNumberId MOVES the webhook to another live number of the workspace (same id, secret and logs) — the way to fix a webhook whose number was deleted (`orphaned: true` in webhooks_list). A number-scoped key can only target its own number (403 NUMBER_MISMATCH); a deleted or unknown number is 404 NUMBER_NOT_FOUND; a target that already has a webhook on the same URL is 409 WEBHOOK_DUPLICATE. bearerAuth=true mints an Authorization: Bearer token (pswh_…) on a webhook without one and returns `bearerToken` once; when one already exists it is 409 WEBHOOK_BEARER_ALREADY_SET (use webhooks_rotate_bearer). bearerAuth=false clears the token; omitting it leaves the token untouched. A token requires an https URL (400 WEBHOOK_HTTPS_REQUIRED). Returns the updated webhook (secret never returned; hasBearerToken included, plus bearerToken once when this call minted it). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
| `name` | string | no | New display name |
| `url` | string | no | New endpoint URL |
| `active` | boolean \| "true" \| "false" \| "1" \| "0" | no | false = pause deliveries, true = resume |
| `events` | string[] | no | Full replacement list of event subscriptions (e.g. ["message.received"], ["message.reaction", "message.edited", "message.deleted"]); "*" = every event, lead.received included |
| `bearerAuth` | boolean \| "true" \| "false" \| "1" \| "0" | no | true = mint an Authorization: Bearer token when none exists (returns bearerToken once; 409 WEBHOOK_BEARER_ALREADY_SET if one exists), false = clear it; omitted = leave unchanged. Requires an https URL |
| `targetWhatsappNumberId` | string | no | Move the webhook to this WhatsApp number id (from numbers_list); sent as the body field whatsappNumberId |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `webhooks_delete`

write · **needs --yes after the user confirms**

PERMANENTLY delete a webhook via DELETE /v1/webhooks/{id}. Irreversible: the subscription and its delivery logs are removed (the endpoint simply stops receiving events; nothing is sent to it). To pause deliveries without losing the webhook, prefer webhooks_update with active=false. Confirm with the user before calling unless they explicitly asked to delete. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `webhook_events`

read-only

Return recent delivery events (received attempts) for one webhook via GET /v1/webhooks/{id}/logs. Each event has event, status (SUCCESS\|FAILED), statusCode, payload, responseBody (what the receiver answered on that attempt, cut to 2 KB; responseTruncated: true when cut; null when there was no reply), durationMs, and createdAt. Optional filters: from/to (ISO 8601, window [from, to)) and status (success\|failed); to see only failures pass failedOnly: true (same as status: "failed"). Logs are kept 30 days. Failed deliveries can be sent again with webhooks_redeliver. Use webhooks_list first to find the id. Number-scoped API key required. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
| `limit` | integer | no | Max events to return (1–50) |
| `event` | string | no | Filter to a single event type |
| `from` | string | no | Only logs created at or after this ISO 8601 instant |
| `to` | string | no | Only logs created before this ISO 8601 instant (exclusive) |
| `status` | "success" \| "failed" | no | Only successful or only failed deliveries |
| `failedOnly` | boolean | no | Shortcut: true = only failed deliveries (status=failed); overrides status |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `webhooks_rotate_secret`

write · **needs --yes after the user confirms**

Mint a NEW signing secret for a webhook via POST /v1/webhooks/{id}/rotate-secret. Returns { secret } — the secret (HMAC key of the x-pilot-status-signature header) is in clear and is shown ONLY in this response: show it to the user once and tell them to store it right away, because no read ever returns it. ROTATION IS IMMEDIATE AND HAS NO OVERLAP WINDOW: the old secret stops verifying the moment this returns (deliveries already in flight may still be signed with it), so the receiver must switch to the new value at once — accept both for a short window on the receiving side, or rotate when the number is quiet. This is also the ONLY way to obtain a secret for a webhook created before 2026-09-15 (hasSecret=false, deliveries go unsigned until a secret is minted) and the only way to recover a lost or leaked secret. Each call replaces the secret again — not idempotent. Needs webhooks:manage (ADMIN or OWNER). A webhook not visible to the credential is 404 WEBHOOK_NOT_FOUND. Confirm with the user before calling unless they explicitly asked to rotate. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `webhooks_rotate_bearer`

write · **needs --yes after the user confirms**

Mint a NEW Authorization: Bearer token for a webhook via POST /v1/webhooks/{id}/rotate-bearer (no body). Returns { id, hasBearerToken: true, bearerToken } — the token (pswh_…) is sent to the receiver as the Authorization: Bearer header on every delivery, is in clear, and is shown ONLY in this response: show it to the user once and tell them to store it right away, because no read ever returns it. ROTATION IS IMMEDIATE AND HAS NO OVERLAP WINDOW: the old bearer token stops being sent the moment this returns (deliveries already in flight may still carry it), so update the receiver at once. The webhook URL must be https (400 WEBHOOK_HTTPS_REQUIRED). Each call replaces the token again — not idempotent. Needs webhooks:manage (ADMIN or OWNER). A webhook not visible to the credential is 404 WEBHOOK_NOT_FOUND. Confirm with the user before calling unless they explicitly asked to rotate. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `webhooks_reactivate`

write · **needs --yes after the user confirms**

Resume deliveries to a webhook PAUSED by the circuit breaker via POST /v1/webhooks/{id}/reactivate (no body). The breaker opens when a destination keeps failing (success rate at or below 20% over the recent deliveries) and then holds new events instead of sending them — webhooks_list and the single-webhook read show it as circuitOpen=true, with heldCount (events retained, kept up to 48h) and droppedCount (events lost because retention was full). Reactivating closes the circuit and releases the held events in order, paced, so fix the receiving endpoint FIRST or it will trip again. This is not webhooks_update active=true: `active` is the user's own on/off switch, the circuit is the automatic pause. Returns { released, stillHeld, circuitOpen, circuitOpenedAt, circuitSuccessPct, heldCount, droppedCount }: `released` events were brought forward now; `stillHeld` ones (beyond the first 1000) leave on their own hourly retry. Idempotent: on a webhook that is already delivering it returns 200 with released: 0. Needs webhooks:manage (ADMIN or OWNER). A webhook not visible to the credential is 404 WEBHOOK_NOT_FOUND. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `webhooks_redeliver`

write · **needs --yes after the user confirms**

Send stored webhook deliveries again via POST /v1/webhooks/{id}/redeliver. Pass EXACTLY ONE form: logId (one log from webhook_events) OR from + to (ISO 8601, window [from, to), at most 30 days — logs are kept 30 days) with an optional event filter, which redelivers every FAILED log in the window, oldest first, capped at 1000 per call (truncated: true means more matched: call again with a later from). Events whose same event type and message later succeeded are skipped (skipped.alreadyDelivered); an event that failed several times is redelivered once; logs without a stored payload (webhook with storePayload:false, or RELAY_ONLY numbers after a success) are skipped (skipped.noPayload). Redeliveries go through the normal delivery queue (same retries and circuit breaker), so the receiver may get duplicates: dedupe on the event id. Returns 202 { queued, skipped: { alreadyDelivered, noPayload }, truncated }. Errors: 400 INVALID_BODY / RANGE_TOO_LARGE / NO_PAYLOAD / UNKNOWN_FIELDS, 404 WEBHOOK_NOT_FOUND / WEBHOOK_LOG_NOT_FOUND, 409 WEBHOOK_PAUSED (the circuit breaker paused the destination: fix it and call webhooks_reactivate first), 429 (10 calls/min per tenant). Not idempotent: each call queues the deliveries again. Needs webhooks:manage (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Webhook id (from webhooks_list) |
| `logId` | string | no | One delivery log id (from webhook_events) to redeliver; not with from/to |
| `from` | string | no | Window start, ISO 8601 (inclusive); requires to |
| `to` | string | no | Window end, ISO 8601 (exclusive); at most 30 days after from |
| `event` | string | no | With from/to: only failed logs of this event type |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
