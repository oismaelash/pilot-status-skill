# numbers

Commands of the `numbers` group. Run each with `pilot-status run <name> --json '<args>'`.

## `numbers_list`

read-only

List all WhatsApp numbers for the tenant via GET /v1/numbers, including per-connection state and aggregate connection status. Needs an account-wide credential: a tenant key, a full-tenant OAuth grant, or an account key with x-workspace-id whose member is not limited to specific numbers (x-whatsapp-number-id does not change this); number keys and per-number grants get 403 NUMBER_SCOPE_NOT_ALLOWED. Soft-deleted numbers are HIDDEN here even while they are still restorable, so a number missing from this list is not necessarily gone: within 30 days of a numbers_delete it can still be recovered with numbers_restore using the id the delete was called with. Meta (Cloud API) items carry a `coexistence` block — see numbers_get for how to read it.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_get`

read-only

Get the full detail of ONE WhatsApp number via GET /v1/numbers/{id}: flat connection `state` / `isFullyConnected`, a `health` block (qualityRating, messagingLimitTier, metaStatus, sendable), and — for official Meta Cloud API numbers — a nested `meta` block with phone, profile, and WABA info from the Meta Graph. `meta` is null for unofficial (QR-paired) numbers. Secrets are never returned. Set `refresh: true` to force a live Meta Graph fetch (cached otherwise). Returns 404 if the id is not in the caller's tenant. To answer whether the number is in COEXISTENCE (still on the WhatsApp Business app while also connected to the Cloud API), read the `coexistence` block — NEVER `meta.phone.platformType`, which says CLOUD_API for a coexistence number because it IS on the Cloud API. `coexistence.status` is CONFIRMED / NO / LIKELY / UNKNOWN, and UNKNOWN does not mean no. `historyImport.status` tells whether the number's old conversations were imported: importing (still arriving) / done (with `conversations`, `messages`, `firstAt`, `lastAt`) / discarded (arrived with import off) / refused (Meta will not resend) / none. `historyImport.progress` says how far it got: `state` unknown / not_started / receiving (new data in the last 15 min) / stalled (nothing new for 15 min) / complete, with `percent` (0-100 or null).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number / instance id |
| `refresh` | boolean \| "true" \| "false" \| "1" \| "0" | no | Force a live Meta Graph fetch instead of the cached snapshot (Meta numbers only) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_me`

read-only

Who am I: returns this API key's own WhatsApp number via GET /v1/numbers/me — `{ id, phone (E.164), profileName, connection ("official" \| "qr"), status, participantId }`. Works with a number key, or a workspace key with the number selector; use it when numbers_list answers 403 NUMBER_SCOPE_NOT_ALLOWED. `participantId` is the opaque id this number carries in group events (compare it with `participantId` / `mentions[].participantId` to know a group message or mention is about this number). It is always null on official numbers; on a QR number it is read from the connected session, so null only when the number is disconnected and was never seen in a group. A workspace key with no number gets 400 NUMBER_SCOPE_REQUIRED: use numbers_get.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_update_profile_name`

write · **needs --yes after the user confirms**

Change the WhatsApp profile name of this API key's own number via PUT /v1/numbers/me/profile-name. QR Code numbers only; official (Meta) numbers answer 400 FEATURE_NOT_SUPPORTED. Provide name with 1-25 characters after trimming; it replaces the current one. Returns { id, name } (id is the number id). Requires `numbers:update`. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `name` | string | yes | New WhatsApp profile name (1-25 characters) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_update_profile_photo`

write · **needs --yes after the user confirms**

Replace the WhatsApp profile photo of this API key's own number via PUT /v1/numbers/me/profile-photo. QR Code numbers only; official (Meta) numbers answer 400 FEATURE_NOT_SUPPORTED. Provide image as a public http(s) URL or a data URI (data:image/jpeg;base64,... or data:image/png;base64,...), JPEG or PNG up to 9 MB; an unusable image answers 400 INVALID_IMAGE. Returns { id } (the number id). Requires `numbers:update`. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `image` | string | yes | Public http(s) URL or data URI (data:image/jpeg;base64,... or data:image/png;base64,...) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_remove_profile_photo`

write · **needs --yes after the user confirms**

Remove the WhatsApp profile photo of this API key's own number via DELETE /v1/numbers/me/profile-photo. QR Code numbers only; official (Meta) numbers answer 400 FEATURE_NOT_SUPPORTED. Returns { id } (the number id). Requires `numbers:update`. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_create`

write · **needs --yes after the user confirms**

BEFORE creating, tell the person what it costs, from workspace_whoami `plan.nextNumber`: an estimate at the time of the call, charged when the number first connects. If it is missing or null, say the cost is unknown. Create a new WhatsApp number (unofficial QR pairing) via POST /v1/numbers and return the QR code / pairing code to connect it. The 201 answer carries a top-level `numberId`: the id of the new WhatsApp number — the same `id` numbers_list returns, the one numbers_get / numbers_delete take, and the `data.numberId` of the number.* webhooks. Keep it. The phone must be unique for the tenant. If that phone was deleted recently it is still held in its 30-day recovery window, and this fails with 409 `NUMBER_SOFT_DELETED` carrying `numberId` and `restorableUntil`: recover that row with numbers_restore instead of creating a second one — creating is not the way to undo a delete. The 201 also carries `pairingCodeExpiresAt`, `qrcodeExpiresAt`, `expiresInSeconds` and `refreshAfter` (nullable) saying how long the pairing code / QR has left. Optional per-number `settings` (all providers: historyImportEnabled, webhookHistoricalMessages, ignoreNewsletters, markReadOnSend; QR numbers only: alwaysOnline, rejectCall, msgRejectCall, readMessages, ignoreGroups, ignoreStatus; null on a QR field resets the provider default) and PII policy `piiMode` (default STORE_INDEFINITE; STORE_X_DAYS requires `piiRetentionDays` in 1–3650; other modes force retention null). Before requesting a pairing code, ask the person to open WhatsApp → Linked devices → Link a device → Link with phone number instead, and wait until they say they're ready ('pronto'). Then call numbers_pairing_code and relay the code immediately, with the seconds left (expiresInSeconds): send the instructions and the validity first, then the code ALONE in a separate message with nothing else in it, so the person can copy it; if you can send only one message, put the code alone on the last line, in a code block. Never request a new code while the person is typing one — each new code invalidates the previous.

| argument | type | required | description |
|---|---|---|---|
| `name` | string | yes | Display name for the number |
| `number` | string | yes | Phone in E.164 digits |
| `linkToApiKey` | boolean \| "true" \| "false" \| "1" \| "0" | no | DEPRECATED and ignored: the backend still accepts this field (so existing callers do not break) but it is a NO-OP and links nothing — the new number is not attached to the calling key. |
| `historyImportEnabled` | boolean \| "true" \| "false" \| "1" \| "0" | no | Import the device history the provider dumps on connect (default TRUE). Decide it HERE: the dump is a one-off burst right after the connection and cannot be requested later, so turning it off with numbers_settings_update after creating races it. |
| `webhookHistoricalMessages` | boolean \| "true" \| "false" \| "1" \| "0" | no | Deliver historical messages to the tenant's webhooks (default false) |
| `ignoreNewsletters` | boolean \| "true" \| "false" \| "1" \| "0" | no | Drop WhatsApp Channel (@newsletter) posts on ingestion: no conversation, no stored message, no webhook (default false) |
| `markReadOnSend` | boolean \| "true" \| "false" \| "1" \| "0" | no | Meta Cloud API numbers only: default for messages_send `markRead` — whether a send shows 'typing' and marks the contact's last inbound message read (default true). Stored but without effect on unofficial numbers (use readMessages there). |
| `alwaysOnline` | boolean \| "true" \| "false" \| "1" \| "0" \| null | no | Keep the WhatsApp presence permanently online. null = provider default. |
| `rejectCall` | boolean \| "true" \| "false" \| "1" \| "0" \| null | no | Auto-reject incoming calls. null = provider default. |
| `msgRejectCall` | string \| null | no | Text replied when a call is rejected (empty = no reply). null = provider default. |
| `readMessages` | boolean \| "true" \| "false" \| "1" \| "0" \| null | no | Mark every received message as read. null = provider default. |
| `ignoreGroups` | boolean \| "true" \| "false" \| "1" \| "0" \| null | no | Drop group messages inside the provider (field name: ignoreGroups). null = provider default. |
| `ignoreStatus` | boolean \| "true" \| "false" \| "1" \| "0" \| null | no | Drop status/stories updates. null = provider default. |
| `piiMode` | "RELAY_ONLY" \| "STORE_X_DAYS" \| "STORE_INDEFINITE" | no | Per-number PII / data-retention policy (default STORE_INDEFINITE): RELAY_ONLY (do not store content), STORE_X_DAYS (store for piiRetentionDays, required) or STORE_INDEFINITE (store forever). |
| `piiRetentionDays` | integer | no | Days to retain stored data when piiMode is STORE_X_DAYS: integer 1–3650. Required for STORE_X_DAYS; ignored and forced null for the other modes. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_delete`

write · **needs --yes after the user confirms**

Delete a WhatsApp number / instance via DELETE /v1/numbers/{id}. This is a REVERSIBLE 30-day soft delete, not a wipe: the row is kept and the response returns `{ ok, restorableUntil }` — an ISO-8601 deadline until which numbers_restore brings the number back. After that deadline a background job purges it for good. What is NOT reversible is the CONNECTION: the paired device is logged out immediately, so a restored number comes back DISCONNECTED and has to be re-paired with numbers_connect (or re-provisioned at Meta). Message history, templates, webhooks and API keys survive the window and are only destroyed at purge time. Does NOT reduce your paid number capacity — the freed slot stays available to reconnect another number within the current billing cycle; to lower paid capacity, schedule a reduction with subscription_extra_numbers_remove (applies next cycle). IMPORTANT for delete-and-recreate flows: while the number sits in the window, re-creating the SAME phone with numbers_create fails with 409 `NUMBER_SOFT_DELETED` (the body carries `numberId` and `restorableUntil`). Recover it with numbers_restore, or destroy it immediately — and irreversibly — with numbers_purge (DELETE /v1/numbers/{id}/purge).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number / instance id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_restore`

write · **needs --yes after the user confirms**

Undo a numbers_delete via POST /v1/numbers/{id}/restore, while the number is still inside its 30-day recovery window (the `restorableUntil` the delete returned). Returns `{ id }` (the restored number id). ⚠️ It restores the number's RECORD, not its connection: the device was logged out when the number was deleted, so after restoring you must re-pair it — numbers_connect for an unofficial (QR) number, or re-provisioning at Meta for a Cloud API one. Do not tell the user the number is working again until it reconnects. Errors: 404 when the id is unknown, was never deleted, or the 30 days have already elapsed (past the window it is indistinguishable from not existing, and there is NO way back — a purged number must be created again from scratch); 409 `NUMBER_ALREADY_ACTIVE` when the same phone has meanwhile been reconnected somewhere else, in which case restoring is impossible and the existing active number is the one to use.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id that was soft-deleted |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_deleted_list`

read-only

List the workspace's deleted numbers that can still be recovered, via GET /v1/numbers/deleted (no params). Returns { numbers: [ { id, number, displayName, deletedAt, restorableUntil } ], retentionDays }. Pass an `id` to numbers_restore before its `restorableUntil`. Needs a workspace credential (a number-scoped key gets 403) and `numbers:restore`.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_purge`

write · **needs --yes after the user confirms**

PERMANENTLY destroy a WhatsApp number via DELETE /v1/numbers/{id}/purge — IRREVERSIBLE, there is no restore afterwards. Unlike numbers_delete (a 30-day soft delete), this erases the number and everything hanging from it right away: message history, chats, templates, webhooks scoped to it and its API keys, and it deregisters a Meta number at Meta. Accepts a number that is already in the recovery window (the usual case: numbers_delete, then numbers_purge) or an active one. Use it when the SAME phone must be created again right now — numbers_create answers 409 `NUMBER_SOFT_DELETED` while the deleted row is still inside the window. Billing is the same as after numbers_delete, so never purge to save money: on Pay As You Go a deleted number is already out of the next cycle's charge, and on the other plans paid capacity only drops through subscription_extra_numbers_remove. Returns `{ id }` (the purged number id). Errors: 403 `PERMISSION_DENIED` unless the consenting user is the workspace OWNER; 404 when the id is unknown or was already purged. The preview reads GET /v1/numbers/{id} (a number already soft-deleted may answer 404 there; the purge itself still accepts it). CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id (active or already soft-deleted) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_logout`

write · **needs --yes after the user confirms**

Log a WhatsApp number's paired device out via POST /v1/numbers/{id}/logout WITHOUT deleting the number (unlike numbers_delete): the number goes off the air for everyone until it is paired again with numbers_connect (QR) or re-provisioned at Meta. `id` accepts the number id or one of its instance ids. Returns `{ instances: [{ ok, error? }] }` — read each item, a provider failure is per instance. Errors: 404 when the id is unknown or outside the credential's grant. Requires `numbers:connect` (ADMIN and up). Confirm with the user first.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id (or instance id) to log out |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_meta_create`

write · **needs --yes after the user confirms**

Add an official Meta Cloud API number with credentials the caller ALREADY holds, via POST /v1/numbers/meta (manual onboarding — typically a reseller with its own WABA and system-user token). Without credentials, use numbers_remote_pairing with provider META (Embedded Signup) instead. Returns 201 `{ number, webhook: { url, verifyToken, routedToPilot } }`: configure `webhook.url` + `verifyToken` in your Meta app UNLESS `routedToPilot` is true. ⚠️ `routeWebhooksToPilot: true` re-points the WHOLE WABA's webhook callback to Pilot Status, away from whatever the app uses today — ask first. Capacity is checked like numbers_create (402 PLAN_NUMBER_LIMIT_REACHED / INSUFFICIENT_FUNDS). Errors: 409 when the number already exists; 403 for a number-scoped key or a per-number OAuth grant (NUMBERS_GRANT_NOT_ALLOWED). Requires `numbers:connect` (ADMIN and up). The access token and app secret are secrets: never echo them. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE.

| argument | type | required | description |
|---|---|---|---|
| `name` | string | yes | Display name of the number in Pilot Status |
| `number` | string | yes | Phone in E.164 digits (+ optional) |
| `metaPhoneId` | string | yes | Meta phone number id |
| `metaWabaId` | string | yes | WhatsApp Business Account id |
| `metaAccessToken` | string | yes | System-user access token with whatsapp_business_messaging |
| `metaAppSecret` | string | yes | App secret of the Meta app (verifies webhook signatures) |
| `metaAppId` | string | yes | Meta app id |
| `routeWebhooksToPilot` | boolean \| "true" \| "false" \| "1" \| "0" | no | true subscribes the WHOLE WABA to Pilot Status's webhook callback (default false) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_meta_lookup`

read-only

Check a Meta Phone Number ID and access token BEFORE numbers_meta_create, via POST /v1/numbers/meta/lookup with body `{ phoneId, accessToken }`: answers `{ displayPhoneNumber, verifiedName }` as Meta holds them, so the person can confirm it is the right number. Nothing is saved. Errors: 422 META_LOOKUP_FAILED (Meta refused the pair: check both), 400 VALIDATION_FAILED, 403 NUMBER_SCOPE_NOT_ALLOWED for a number-scoped credential. Requires `numbers:connect` (ADMIN and up). The access token is a secret: never echo it.

| argument | type | required | description |
|---|---|---|---|
| `phoneId` | string | yes | Meta phone number id |
| `accessToken` | string | yes | Access token with whatsapp_business_management |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_pay`

write · **needs --yes after the user confirms**

Pay the pending extra-number charge of ONE number via POST /v1/numbers/{id}/pay and resume sending from it. ⚠️ This CHARGES MONEY right away (wallet credits first, then the saved card): confirm with the user before calling it. Use it when a number has `extraChargeUnpaidSince` set (numbers_list / numbers_get) or a send was refused with `409 NUMBER_BLOCKED` and `reason: "extra_charge_unpaid"`: the extra number is charged when a number first connects, and a refused charge blocks sending from that number until it is paid. Returns `{ status }`: `paid` (one extra was bought, the block is lifted) or `not_required` (nothing is owed for this number; safe to call again). Errors: 402 `PAYMENT_FAILED` (the saved card was refused: the user must fix or replace the card) or `INSUFFICIENT_FUNDS` (no balance and no usable card: top up the wallet or save a card, either one retries the charge by itself); 502 `PAYMENT_PROVIDER_ERROR` (the charge could not be confirmed; it is retried automatically, do NOT call again in a loop); 409 `PAYMENT_IN_PROGRESS` (another payment for this workspace is running, retry in a few seconds); 404 `NUMBER_NOT_FOUND`; 403 when the key is number-scoped or lacks `billing:manage` (with an OAuth token only the workspace OWNER has it). A number connected by QR code that stays unpaid for 7 days is disconnected (`extraChargeDisconnectAt`); a Meta Cloud API number is not, it stays blocked.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id whose extra-number charge is unpaid |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_history_sync`

write · **needs --yes after the user confirms**

Ask Meta to send again the chat history of an official number in coexistence (still on the WhatsApp Business app) via POST /v1/numbers/{id}/history-sync. No body; answers 202 `{ requested: true }`: the history arrives later, in the background — follow it in numbers_get `historyImport` and read it with messages_history. Meta delivers the history ONCE: do not call it in a loop. Errors (422): HISTORY_SYNC_NOT_SUPPORTED (not an official number), HISTORY_SYNC_NOT_AVAILABLE (the number did not come from the WhatsApp Business app), HISTORY_SYNC_WINDOW_CLOSED (more than 24h since it connected), HISTORY_SYNC_LIMIT_REACHED (already delivered once); 404 NUMBER_NOT_FOUND. Requires `numbers:connect` (ADMIN and up).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Official WhatsApp number id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_meta_health_check`

read-only

Queue ONE fresh check of an official number's health at Meta (quality rating, messaging limit, status) via POST /v1/numbers/{id}/meta-health-check. No body; changes nothing — it only re-reads Meta. Answers 202 `{ status }`: `queued`, or `recently_checked` (a check ran in the last 10 minutes; nothing new is queued). Read the result a little later in the `health` block of numbers_get. Errors: 422 NOT_OFFICIAL_NUMBER (a QR number has no Meta health), 503 CHECK_UNAVAILABLE (could not be queued now, try later), 404 NUMBER_NOT_FOUND. Requires `numbers:read`.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Official WhatsApp number id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_webhook_verify_token`

read-only

Read again the webhook verify token of an official number added with its own Meta credentials (numbers_meta_create returns it once) via GET /v1/numbers/{id}/webhook-verify-token: `{ verifyToken, webhookUrl }`, both null when the number has none. Paste them in the Meta app's webhook settings. It is a CREDENTIAL: never echo it beyond what the person asked for. Needs a person's credential (OAuth sign-in or account key) — a workspace API key gets 403 PERSON_CREDENTIAL_REQUIRED — and the workspace OWNER (`apikeys:reveal`). 404 NUMBER_NOT_FOUND. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Official WhatsApp number id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_cloud_api_register`

write · **needs --yes after the user confirms**

Register (or re-register) an official Meta number on the WhatsApp Cloud API via POST /v1/numbers/{id}/cloud-api/register. Use it when a Meta number is not a Cloud API number yet (settings writes fail with Meta 141000) or to apply a display name Meta approved. `pin` is the number's 6-digit two-step-verification PIN: optional, needed when the answer is PIN_MISMATCH. Treat the PIN as a secret: never repeat it to the user. Returns { status, message, metaCode }, status one of REGISTERED, COEXISTENCE (the number lives in the WhatsApp Business app; Meta will not register it), PIN_MISMATCH (send the right pin), NOT_VERIFIED, RATE_LIMITED (Meta is blocking PIN attempts) or FAILED (message says why). At most 5 attempts per number per hour (shared with the dashboard): over it, 429 RATE_LIMITED with Retry-After — wait, do not retry in a loop. 422 FEATURE_NOT_SUPPORTED for a QR number; 400 INVALID_PIN; 404 NUMBER_NOT_FOUND. Needs `numbers:update`.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id (official Meta number) |
| `pin` | string | no | The number's 6-digit two-step-verification PIN (secret). Optional. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_status`

read-only

Get the live connection state of a WhatsApp number via GET /v1/numbers/{id}/status (e.g. OPEN, CONNECTING, CLOSE). A Meta number still inside the Embedded Signup dialog answers PENDING, and EXPIRED once that window closed without completion.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number / instance id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_wait_connected`

read-only

Wait until a WhatsApp number is connected, via GET /v1/numbers/{id}/status?waitFor=connected. Call it RIGHT AFTER you give the human the pairing code (numbers_connect) or the Meta signup link (numbers_remote_pairing), and as soon as it returns connected=true TELL THE HUMAN, on your own, that their WhatsApp is connected. Returns { connected, status, waitedSeconds }. One call waits at most 55 s. On connected=false with status PENDING/CONNECTING/CLOSE, call it again (up to 3 times, about 3 minutes in all) and tell the human you are still waiting; status EXPIRED means the Meta link expired: create a new one. Errors: 404 unknown number, 429 too many concurrent waits in the workspace (retry in a few seconds).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number / instance id |
| `timeoutSeconds` | integer | no | Seconds to wait, 1-55 (default 55). |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_connect`

write · **needs --yes after the user confirms**

Get the QR code and the 8-character pairing code to connect a QR number via GET /v1/numbers/{id}/connect. Returns { qrcodeBase64, pairingCode, pairingCodeExpiresAt, qrcodeExpiresAt, expiresInSeconds, refreshAfter }: `pairingCodeExpiresAt` is when the code dies, `qrcodeExpiresAt` when the current QR image rotates, `expiresInSeconds` the seconds left (server clock) and `refreshAfter` when to ask for a new code. While a code is still valid, calling again returns the SAME code and expiry. Prefer the pairingCode in a chat; scanning the QR also works when the user can see it on another screen. Before requesting a pairing code, ask the person to open WhatsApp → Linked devices → Link a device → Link with phone number instead, and wait until they say they're ready ('pronto'). Then call numbers_pairing_code and relay the code immediately, with the seconds left (expiresInSeconds): send the instructions and the validity first, then the code ALONE in a separate message with nothing else in it, so the person can copy it; if you can send only one message, put the code alone on the last line, in a code block. Never request a new code while the person is typing one — each new code invalidates the previous. Returns 409 if the number is already connected (state OPEN). Not for official (Meta) numbers: use numbers_remote_pairing.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number / instance id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_pairing_code`

write · **needs --yes after the user confirms**

Issue a fresh 8-character pairing code for a QR number via POST /v1/numbers/{id}/pairing-code (no body). Returns { pairingCode, pairingCodeExpiresAt, expiresInSeconds, refreshAfter, previousCodeInvalidated }: `pairingCodeExpiresAt` is when the code dies, `expiresInSeconds` the seconds left (server clock), `refreshAfter` when to ask for a new one. Each new code invalidates the previous one and sends a push to the phone. Before requesting a pairing code, ask the person to open WhatsApp → Linked devices → Link a device → Link with phone number instead, and wait until they say they're ready ('pronto'). Then call numbers_pairing_code and relay the code immediately, with the seconds left (expiresInSeconds): send the instructions and the validity first, then the code ALONE in a separate message with nothing else in it, so the person can copy it; if you can send only one message, put the code alone on the last line, in a code block. Never request a new code while the person is typing one — each new code invalidates the previous. Errors: 404 unknown number; 409 (state OPEN) already connected; 422 NUMBER_WITHOUT_PHONE; 502 PAIRING_CODE_UNAVAILABLE; 503 PAIRING_CODE_IN_PROGRESS (another request is issuing a code — retry in a few seconds). Not for official (Meta) numbers: use numbers_remote_pairing.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number / instance id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_remote_pairing`

write · **needs --yes after the user confirms**

Start REMOTE onboarding of a WhatsApp number and return a link the user opens in their own browser to finish connecting (POST /v1/numbers/remote-pairing), including official and coexistence numbers. For an official number this ONE Meta link is the only setup step outside the chat: the user signs in with their own Facebook and you never receive their password. Tell the user this before sending the link. Before calling, ASK the user which connection type they want: • Official Meta, Embedded Signup: `provider:"META"`, `metaFlow:"embedded"` (Facebook dialog; the user picks the number there, so name/number are optional). • Official Meta, Cloud API credentials: `provider:"META"`, `metaFlow:"credentials"` (hosted form to paste WABA/phone-id/token). • QR number (Pilot Status QR): `provider:"PILOT_STATUS"`, `name` AND `number` are REQUIRED; the link shows a QR / pairing code. In a chat, numbers_connect with the 8-character pairingCode is usually simpler. Before requesting a pairing code, ask the person to open WhatsApp → Linked devices → Link a device → Link with phone number instead, and wait until they say they're ready ('pronto'). Then call numbers_pairing_code and relay the code immediately, with the seconds left (expiresInSeconds): send the instructions and the validity first, then the code ALONE in a separate message with nothing else in it, so the person can copy it; if you can send only one message, put the code alone on the last line, in a code block. Never request a new code while the person is typing one — each new code invalidates the previous. Returns the link to hand to the user: `remotePairingUrl` (+ `expiresAt`) for Meta, or the hosted connect URL for Pilot Status. `numberId` (with `provider:"META"`) re-signs a fresh link for an EXISTING Meta placeholder awaiting connection; `settings` cannot be sent with it (change them with numbers_settings_update). Optional per-number `settings` block (same fields as numbers_settings_update: historyImportEnabled, webhookHistoricalMessages, ignoreNewsletters, markReadOnSend, alwaysOnline, rejectCall, msgRejectCall, readMessages, ignoreGroups, ignoreStatus), `branding` (connect-page override: logoUrl, primaryColor, backgroundColor, companyName, subtitle, supportUrl, defaultRedirectUrl, hidePilotStatusBranding, button) and `sendViaWhatsApp` (PILOT_STATUS only; automatic sending is currently DISABLED, so the link is returned with a warning and must be delivered by you). Errors with numberId: 400 NUMBER_ID_META_ONLY / SETTINGS_WITH_NUMBER_ID, 404 NUMBER_NOT_FOUND, 409 NUMBER_NOT_OFFICIAL / NUMBER_ALREADY_CONNECTED. Requires a tenant- or number-scoped key; NOT available for per-number OAuth connections (403).

| argument | type | required | description |
|---|---|---|---|
| `provider` | "PILOT_STATUS" \| "META" | no | PILOT_STATUS = unofficial QR; META = official Cloud API (default PILOT_STATUS) |
| `metaFlow` | "embedded" \| "credentials" | no | For META: 'embedded' = Facebook Embedded Signup, 'credentials' = manual Cloud API form |
| `name` | string | no | Display name (required for PILOT_STATUS; optional label for META) |
| `number` | string | no | Phone in E.164 digits (required for PILOT_STATUS) |
| `redirectUrl` | string | no | Where to send the user after connecting |
| `externalRef` | string | no | Your own reference id, echoed back |
| `numberId` | string | no | For provider META: existing pending (Meta) number id whose pairing link should be re-signed (old link invalidated). Cannot be combined with settings. |
| `sendViaWhatsApp` | boolean \| "true" \| "false" \| "1" \| "0" | no | PILOT_STATUS only: ask the platform to send the pairing link over WhatsApp. The automatic send is currently DISABLED: the response carries a warning and the link; deliver it yourself. |
| `settings` | object | no | Optional per-number settings applied when the number is created (same fields as numbers_settings_update). Cannot be combined with numberId (400 SETTINGS_WITH_NUMBER_ID). |
| `branding` | object | no | Optional per-link branding override for the connect page: logoUrl, primaryColor, backgroundColor, companyName, subtitle, supportUrl, defaultRedirectUrl, hidePilotStatusBranding, button { variant, label, primaryColor, textColor, radius, size, fullWidth, icon, height, width, hideProvenance }. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_check`

read-only

Check whether one or more phone numbers exist on WhatsApp via POST /v1/numbers/check. ONLY for unofficial (QR Code) numbers — Meta Cloud API numbers return 400 NOT_SUPPORTED_FOR_META. For Brazilian (+55) mobile numbers it double-checks the 9th-digit variant to avoid false negatives. Returns results[] with { input, exists, number (the registered WhatsApp digits to send to, or null), name }.

| argument | type | required | description |
|---|---|---|---|
| `numbers` | string[] | no | Phone numbers to check (1–20, E.164 digits). Provide this OR `number`. |
| `number` | string | no | A single phone number to check (E.164 digits). Alternative to `numbers`. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_settings_update`

write · **needs --yes after the user confirms**

Update per-number settings via PATCH /v1/numbers/{id}. This is the ONLY settings endpoint — there is no POST /v1/numbers/{id}/settings, and a `syncFullHistory` setting does not exist here. Partial: only the fields you send change. HISTORY (all providers): on connect, WhatsApp dumps the device's history and the platform imports up to 30 days back. `historyImportEnabled` decides whether it is stored, and it defaults to TRUE — decide it on numbers_create, because the dump is a one-off burst right after the connection and changing the flag afterwards arrives too late. `webhookHistoricalMessages` decides whether those old messages are DELIVERED to the tenant's webhook — false by default, because every reconnect replays the history and the integration cannot tell it apart from new traffic (on the FREE plan it also consumes inbound quota). To READ history use messages_history instead. CHANNELS (all providers): `ignoreNewsletters: true` drops WhatsApp Channel (@newsletter) posts on ingestion — no conversation, no stored message, no webhook. It is NOT a provider field: the provider has no @newsletter gate to push it to (unlike ignoreGroups, which it applies itself), so a channel post always arrives and can only be refused on our side. A Meta number never receives channels, so there it is stored with nothing to drop. READ ON SEND (Meta only): `markReadOnSend` (default true) is the default for messages_send `markRead` — false sends without 'typing' and leaves the contact's last inbound message unread. No effect on unofficial numbers (their read-on-arrival is `readMessages`). ADVANCED (QR Code / unofficial numbers only): alwaysOnline, rejectCall, msgRejectCall, readMessages, ignoreGroups, ignoreStatus. Use exactly these field names — NOT `groupsIgnore`/`readStatus`/`msgCall`. Passing null resets a field to the provider default. On a Meta number these are stored but never applied; the response's `settings.appliesTo.advanced` says `none` in that case. Values are persisted on the number AND pushed to its connected instances; `settingsSync` reports { applied, failed, skipped }. The push is best-effort — a disconnected instance picks the value up on its next provisioning. PII POLICY: `piiMode` is RELAY_ONLY, STORE_X_DAYS or STORE_INDEFINITE; `piiRetentionDays` is REQUIRED as an integer 1–3650 only when piiMode is STORE_X_DAYS (otherwise it is forced null). Invalid values answer 400. `piiRetentionDays` without `piiMode` has no effect. RENAME: `displayName` renames the number (non-empty; shown as `name` in the response; 400 INVALID_DISPLAY_NAME when blank). It can be sent alone or with settings.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id |
| `displayName` | string | no | New name of the number (rename). Non-empty. |
| `historyImportEnabled` | boolean \| "true" \| "false" \| "1" \| "0" | no | Import the provider's on-connect history dump into the chat (default TRUE). On an already-connected number this only affects the NEXT connection: the history of the one that already happened cannot be fetched again. |
| `webhookHistoricalMessages` | boolean \| "true" \| "false" \| "1" \| "0" | no | Deliver historical messages to the tenant's webhooks (default false) |
| `ignoreNewsletters` | boolean \| "true" \| "false" \| "1" \| "0" | no | Drop WhatsApp Channel (@newsletter) posts on ingestion: no conversation, no stored message, no webhook (default false) |
| `markReadOnSend` | boolean \| "true" \| "false" \| "1" \| "0" | no | Meta Cloud API numbers only: default for messages_send `markRead` — whether a send shows 'typing' and marks the contact's last inbound message read (default true). Stored but without effect on unofficial numbers (use readMessages there). |
| `alwaysOnline` | boolean \| "true" \| "false" \| "1" \| "0" \| null | no | Keep the WhatsApp presence permanently online. null = provider default. |
| `rejectCall` | boolean \| "true" \| "false" \| "1" \| "0" \| null | no | Auto-reject incoming calls. null = provider default. |
| `msgRejectCall` | string \| null | no | Text replied when a call is rejected (empty = no reply). null = provider default. |
| `readMessages` | boolean \| "true" \| "false" \| "1" \| "0" \| null | no | Mark every received message as read. null = provider default. |
| `ignoreGroups` | boolean \| "true" \| "false" \| "1" \| "0" \| null | no | Drop group messages inside the provider (field name: ignoreGroups). null = provider default. |
| `ignoreStatus` | boolean \| "true" \| "false" \| "1" \| "0" \| null | no | Drop status/stories updates. null = provider default. |
| `piiMode` | "RELAY_ONLY" \| "STORE_X_DAYS" \| "STORE_INDEFINITE" | no | Per-number PII / data-retention policy (default STORE_INDEFINITE): RELAY_ONLY (do not store content), STORE_X_DAYS (store for piiRetentionDays, required) or STORE_INDEFINITE (store forever). |
| `piiRetentionDays` | integer | no | Days to retain stored data when piiMode is STORE_X_DAYS: integer 1–3650. Required for STORE_X_DAYS; ignored and forced null for the other modes. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_resume_sending`

write · **needs --yes after the user confirms**

Resume sending from a number whose sending was paused, via POST /v1/numbers/{id}/resume-sending (no body). Sending is paused automatically when WhatsApp starts refusing messages from the number (e.g. error 463 / shadowban): queued messages are held. This releases them, with a paced warm-up for the first minutes so the backlog does not trigger the block again. Only call it once the cause is fixed (e.g. the number was reconnected) and the user asked to resume. Safe to repeat. Returns { previousStatus, resumedConnections, warmedConnections }. 404 NUMBER_NOT_FOUND; 403 without `numbers:connect` (ADMIN and up).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id whose sending to resume |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_instances_list`

read-only

List the connections (linked devices) of a QR number via GET /v1/numbers/{id}/instances. Returns `{ data: [{ id, name, status, primary, createdAt }], limit }` — oldest first; `status` is connected \| connecting \| disconnected; `primary` is true for the connection sends use; `limit` is the per-number connection cap (4). Official (Meta) numbers answer 409 NUMBER_IS_OFFICIAL. Errors: 404 NUMBER_NOT_FOUND (or outside the key's grant). Needs `numbers:read`.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_instances_add`

write · **needs --yes after the user confirms**

Add a connection (linked device) to a QR number via POST /v1/numbers/{id}/instances. Optional `name` (1-80 characters). Returns `{ connection, reused }`: 201 with a new connection, or 200 with `reused: true` when a connection that was started and not connected was given back instead. The number's connection cap is 4; adding a connection never charges extra (capacity and charge are per number). Errors: 404 NUMBER_NOT_FOUND; 409 NUMBER_IS_OFFICIAL / NUMBER_CONNECTION_LIMIT_REACHED / NO_CONNECTION_YET; 400 UNKNOWN_FIELDS / INVALID_NAME / INVALID_BODY; 402 PLAN_NUMBER_LIMIT_REACHED on a full Free plan; 503 CONNECTION_UNAVAILABLE. Connect the new connection with numbers_connect. Needs `numbers:connect`.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id |
| `name` | string | no | Optional display name for the new connection (1-80 characters) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_instances_rename`

write · **needs --yes after the user confirms**

Rename ONE connection (linked device) of a QR number via PATCH /v1/numbers/{id}/instances/{instanceId} with `{ name }`. Only `name` can be changed (1-80 characters); credentials are server-owned and refused with 400 UNKNOWN_FIELDS. Returns `{ connection: { id, name, status, primary, createdAt } }`. Errors: 404 NUMBER_NOT_FOUND / CONNECTION_NOT_FOUND; 400 UNKNOWN_FIELDS / NOTHING_TO_UPDATE / INVALID_NAME; 409 NUMBER_IS_OFFICIAL. Needs `numbers:update`.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id |
| `instanceId` | string | yes | Connection (instance) id from numbers_instances_list |
| `name` | string | yes | New display name for the connection (1-80 characters) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_instances_delete`

write · **needs --yes after the user confirms**

Remove ONE connection (linked device) of a QR number via DELETE /v1/numbers/{id}/instances/{instanceId}. The removed connection is logged out and cannot be restored (pair a new connection instead). When the connection is CONNECTED, `confirmNumber` (the number's phone in E.164, compared by digits, never echoed) is required; a not-connected connection needs none. The number's LAST connection is refused with 409 LAST_CONNECTION — delete the number with numbers_delete instead. Returns 204 with no body (a repeat answers 404 CONNECTION_NOT_FOUND: treat it as already removed). Errors: 404 NUMBER_NOT_FOUND / CONNECTION_NOT_FOUND; 409 NUMBER_IS_OFFICIAL / LAST_CONNECTION; 400 CONFIRMATION_MISMATCH / UNKNOWN_FIELDS / INVALID_BODY; 502 CONNECTION_REMOVE_FAILED. Needs `numbers:delete`. Confirm with the user first. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id |
| `instanceId` | string | yes | Connection (instance) id from numbers_instances_list |
| `confirmNumber` | string | no | Required when the connection is connected: the number's phone in E.164 (e.g. +5511999999999), compared by digits; not needed for a not-connected connection |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `numbers_connect_abandon`

write · **needs --yes after the user confirms**

Give up a connection that was STARTED AND NOT FINISHED on a QR number via POST /v1/numbers/{id}/connect/abandon. Pass `instanceId` to pick one connection; without it the route acts only when exactly ONE connection is not connected (with several it answers 409 INSTANCE_ID_REQUIRED). A CONNECTED connection is never touched. Returns `{ abandoned: true }` when a pending connection was removed, `{ abandoned: false }` when nothing was pending. Errors: 404 NUMBER_NOT_FOUND / CONNECTION_NOT_FOUND; 409 NUMBER_IS_OFFICIAL / INSTANCE_ID_REQUIRED; 502 CONNECTION_REMOVE_FAILED. Needs `numbers:connect`. Confirm with the user first. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id |
| `instanceId` | string | no | Connection (instance) id to abandon; omit only when exactly one is pending |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
