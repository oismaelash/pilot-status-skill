# workspace-webhooks

Commands of the `workspace-webhooks` group. Run each with `pilot-status run <name> --json '<args>'`.

## `workspace_webhooks_list`

read-only

List the workspace webhooks via GET /v1/workspace/webhooks (oldest first) — the registry that receives WORKSPACE events: phone_line.* (purchase, activation code, renewal, suspension...) and wallet.topup_paid (a wallet top-up was credited). Separate from the number webhooks of webhooks_list. Returns { webhooks: [{ id, name, url, events, active, lastDeliveryAt, lastStatusCode, createdAt, hasSecret, hasBearerToken }], events: [...] } — `events` is the catalogue of subscribable event names. The signing secret and bearer token are never returned. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_webhooks_get`

read-only

Fetch ONE workspace webhook via GET /v1/workspace/webhooks/{webhookId}. Returns { webhook: { id, name, url, events, active, lastDeliveryAt, lastStatusCode, createdAt, hasSecret, hasBearerToken } } — never the signing secret or bearer token. Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Workspace webhook id (from workspace_webhooks_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_webhooks_create`

write · **needs --yes after the user confirms**

Create a workspace webhook via POST /v1/workspace/webhooks. Returns { webhook: { id, name, url, events, active, hasSecret, hasBearerToken, secret, bearerToken?, createdAt } }. ⚠️ `secret` (starts with whsec_) signs every delivery (x-pilot-status-signature, X-Hub-Signature-256 and Standard Webhooks headers when whsec_) and is returned ONLY in this response: show it to the user ONCE, telling them to store it now — it can never be read again; workspace_webhooks_rotate_secret mints a new one. `bearerAuth: true` also mints an Authorization: Bearer token (pswh_…) returned once as `bearerToken`, requiring an https URL (400 WEBHOOK_HTTPS_REQUIRED); rotate it with workspace_webhooks_rotate_bearer. Do not repeat secret or token later in the conversation. Not idempotent: each call creates another webhook with another secret, so do not retry blindly. "*" subscribes to every workspace event, wallet.topup_paid included; an explicit list gets only what it names. 400 INVALID_WEBHOOK for a non-https URL or an empty/unknown event list; 400 WEBHOOK_URL_REFUSED for an internal/private destination. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `url` | string | yes | https URL on a public address (an internal or private destination is 400 WEBHOOK_URL_REFUSED) |
| `events` | string[] | yes | Non-empty list of event names from the `events` catalogue of workspace_webhooks_list (e.g. ["wallet.topup_paid"]). "*" = every workspace event (every phone_line.* event plus wallet.topup_paid, and events added later); an explicit list gets only the events it names |
| `name` | string | no | Display name, up to 100 characters; blank = the URL's hostname |
| `bearerAuth` | boolean \| "true" \| "false" \| "1" \| "0" | no | true = mint an Authorization: Bearer token (pswh_…) returned once as bearerToken; requires an https URL (400 WEBHOOK_HTTPS_REQUIRED); false/omitted = no token |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_webhooks_update`

write · **needs --yes after the user confirms**

Update a workspace webhook via PATCH /v1/workspace/webhooks/{webhookId}. Any subset of: name, url, events (REPLACES the whole list; validated against the workspace event set), active (false pauses deliveries without deleting, true resumes), bearerAuth. Omitted fields stay as they are. The signing secret never changes and is never returned. bearerAuth=true mints an Authorization: Bearer token (pswh_…) when none exists and returns `bearerToken` once; when one already exists it is 409 WEBHOOK_BEARER_ALREADY_SET (use workspace_webhooks_rotate_bearer). bearerAuth=false clears the token; omitting it leaves the token untouched. A token requires an https URL (400 WEBHOOK_HTTPS_REQUIRED). Only a URL that changes is checked again (400 WEBHOOK_URL_REFUSED), so a webhook can always be paused. Returns { webhook } (hasSecret/hasBearerToken included; bearerToken once when minted). Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Workspace webhook id (from workspace_webhooks_list) |
| `name` | string | no | Display name, up to 100 characters; blank = the URL's hostname |
| `url` | string | no | https URL on a public address (an internal or private destination is 400 WEBHOOK_URL_REFUSED) |
| `events` | string[] | no | Non-empty list of event names from the `events` catalogue of workspace_webhooks_list (e.g. ["wallet.topup_paid"]). "*" = every workspace event (every phone_line.* event plus wallet.topup_paid, and events added later); an explicit list gets only the events it names |
| `active` | boolean \| "true" \| "false" \| "1" \| "0" | no | false = pause deliveries, true = resume |
| `bearerAuth` | boolean \| "true" \| "false" \| "1" \| "0" | no | true = mint an Authorization: Bearer token when none exists (returns bearerToken once; 409 WEBHOOK_BEARER_ALREADY_SET if one exists), false = clear it; omitted = leave unchanged. Requires an https URL |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_webhooks_delete`

write · **needs --yes after the user confirms**

PERMANENTLY delete a workspace webhook via DELETE /v1/workspace/webhooks/{webhookId}. Irreversible: the webhook, its signing secret and its whole delivery history are removed, and its endpoint stops receiving events. To stop deliveries without losing it, prefer workspace_webhooks_update with active=false. Confirm with the user before calling unless they explicitly asked to delete. Returns { id }. Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Workspace webhook id (from workspace_webhooks_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_webhooks_deliveries_list`

read-only

List the latest deliveries of one workspace webhook via GET /v1/workspace/webhooks/{webhookId}/deliveries, newest first. Returns { deliveries: [{ id, event, status (PENDING \| DELIVERED \| FAILED), attempts, responseStatus, lastError, createdAt, deliveredAt }] } — never the payload (read one delivery with workspace_webhooks_deliveries_get). Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Workspace webhook id (from workspace_webhooks_list) |
| `limit` | integer | no | How many deliveries, 1–200 (default 50); anything else is 400 INVALID_LIMIT |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_webhooks_deliveries_get`

read-only

Read ONE workspace webhook delivery in full via GET /v1/workspace/webhooks/{webhookId}/deliveries/{deliveryId}: the list's fields plus the last attempt's durationMs and responseBody, and `payload` — the exact JSON string that was POSTed and signed, so it checks against the X-Pilot-Status-Signature the receiver got. ⚠️ A phone_line.code_received payload carries the line's ACTIVATION CODE: show it only to the user who asked for this delivery. 404 WEBHOOK_DELIVERY_NOT_FOUND for an unknown id, another workspace's delivery, or a delivery of another webhook. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Workspace webhook id (from workspace_webhooks_list) |
| `deliveryId` | string | yes | Delivery id (from workspace_webhooks_deliveries_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_webhooks_rotate_secret`

write · **needs --yes after the user confirms**

Rotate the signing secret of ONE workspace webhook via POST /v1/workspace/webhooks/{webhookId}/rotate-secret (no body). Returns 200 { id, hasSecret: true, secret: "whsec_…" } — it shows the NEW secret ONCE: store it and update the receiver right away. The old secret stops working IMMEDIATELY (no overlap), so the receiver rejects every delivery until it verifies with the new one. The preview reads GET /v1/workspace/webhooks/{webhookId}. Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Workspace webhook id (from workspace_webhooks_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_webhooks_rotate_bearer`

write · **needs --yes after the user confirms**

Mint (or replace) the Authorization: Bearer token of ONE workspace webhook via POST /v1/workspace/webhooks/{webhookId}/rotate-bearer (no body). Returns 200 { id, hasBearerToken: true, bearerToken: "pswh_…" } — it shows the NEW token ONCE: store it and update the receiver right away. The old token stops being sent IMMEDIATELY (no overlap). The webhook URL must be https (400 WEBHOOK_HTTPS_REQUIRED). The preview reads GET /v1/workspace/webhooks/{webhookId}. Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Workspace webhook id (from workspace_webhooks_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
