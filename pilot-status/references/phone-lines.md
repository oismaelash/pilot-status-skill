# phone-lines

Commands of the `phone-lines` group. Run each with `pilot-status run <name> --json '<args>'`.

## `phone_lines_list`

read-only

List the workspace's phone lines (Brazilian landlines rented to receive WhatsApp verification calls), newest purchase first, via GET /v1/phone-lines. `includeClosed: true` adds finished lines (RETURNED, CANCELED). Not paginated. Returns `{ lines }`. Requires `phone_lines:read` (ADMIN and up). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `includeClosed` | boolean \| "true" \| "false" \| "1" \| "0" | no | true also lists RETURNED and CANCELED lines |

## `phone_lines_get`

read-only

Get one phone line via GET /v1/phone-lines/{id}: status (ACTIVE, PAYMENT_PENDING, SUSPENDED, RETURNED, CANCELED), `currentPeriodEnd`, `cancelAtPeriodEnd`, price. 404 LINE_NOT_FOUND for an unknown line or another workspace's. Requires `phone_lines:read` (ADMIN and up). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |

## `phone_lines_available`

read-only

Search numbers that can be bought right now in one Brazilian area code via GET /v1/phone-lines/available?ddd=11. Returns `{ ddd, totalAvailable, numbers: [{ number, display }], price, currency }` — `price` is the MONTHLY price of ONE line for this workspace and `number` is exactly what phone_lines_purchase takes. Every call spends the supplier's shared request budget: do not poll. Errors: 400 INVALID_AREA_CODE, 503 SUPPLIER_UNAVAILABLE. Requires `phone_lines:purchase` (OWNER only). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key).

| argument | type | required | description |
|---|---|---|---|
| `ddd` | string | yes | Two-digit Brazilian area code (DDD), e.g. 11 |

## `phone_lines_purchase`

write · **needs --yes after the user confirms**

💳 BUY 1 to 10 phone lines via POST /v1/phone-lines — this CHARGES MONEY: each number is a monthly subscription charged now (wallet first, then the saved card). Numbers must come from phone_lines_available. Each number is bought on its own: answer 200 `{ results: [{ number, ok, lineId \| code, error }] }` — read EVERY item, one may fail while others are charged. Per-item money codes: PAYMENT_FAILED, PAYMENT_PROVIDER_ERROR (the card MAY have been charged — list lines before retrying), PURCHASE_NOT_COMPLETED (refunded to the wallet), REQUEST_ALREADY_PROCESSED (this idempotency key already ran for that number). A 400/403 means nothing was attempted (403 VERIFICATION_REQUIRED / VERIFICATION_REJECTED: run phone_lines_verification_* first). `idempotencyKey` is sent as the Idempotency-Key header; reuse the SAME value to retry safely after a timeout (a fresh UUID is generated when omitted). The preview reads phone_lines_available for each area code to show the price. Requires `phone_lines:purchase` (OWNER only). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `numbers` | string[] | yes | 1 to 10 numbers to buy, no duplicates |
| `idempotencyKey` | string | no | Idempotency-Key header; reuse it on a retry so nothing is bought twice |

## `phone_lines_cancel`

write · **needs --yes after the user confirms**

Cancel a phone line via DELETE /v1/phone-lines/{id}; answers `{ line }` as it is afterwards. An ACTIVE (paid) line is NOT refunded: it stays usable until `currentPeriodEnd` and comes back with `cancelAtPeriodEnd: true` (calling again is a no-op). ⚠️ An UNPAID line (PAYMENT_PENDING, SUSPENDED) is returned to the carrier NOW — irreversible, the number can never be bought back. 409 NOT_CANCELABLE for a finished line, 404 LINE_NOT_FOUND. The preview reads GET /v1/phone-lines/{id}. Requires `phone_lines:cancel` (OWNER only). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |

## `phone_lines_activations_list`

read-only

List a line's verification-code requests, newest first, codes included, via GET /v1/phone-lines/{id}/activations. `limit` 1..100 (default 20). 404 LINE_NOT_FOUND. Requires `phone_lines:read` (ADMIN and up). An activation is `{ id, phoneLineId, status, code, failureReason, hasAudio, pollDeadline, … }`; status WAITING → CAPTURED → TRANSCRIBED (`code`), or TIMED_OUT / FAILED. The code is a credential: show it only to the user who asked. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |
| `limit` | integer | no | How many requests (1..100, default 20) |

## `phone_lines_activation_request`

write · **needs --yes after the user confirms**

Prepare a line to capture a NEW WhatsApp verification call via POST /v1/phone-lines/{id}/activations (no body). It does NOT place the call: after the 201 `{ activation }`, ask WhatsApp to verify the number BY CALL within 5 minutes (`pollDeadline`), then poll phone_lines_activation_get every few seconds until TRANSCRIBED (`code`), TIMED_OUT or FAILED; CAPTURED without `failureReason` means the code is still being read — keep polling. Errors: 404 LINE_NOT_FOUND; 409 LINE_NOT_ACTIVE; 409 ACTIVATION_IN_PROGRESS (cancel the waiting one with phone_lines_activation_cancel); 503 SUPPLIER_UNAVAILABLE. Requires `phone_lines:read` (ADMIN and up). An activation is `{ id, phoneLineId, status, code, failureReason, hasAudio, pollDeadline, … }`; status WAITING → CAPTURED → TRANSCRIBED (`code`), or TIMED_OUT / FAILED. The code is a credential: show it only to the user who asked. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |

## `phone_lines_activation_cancel`

write · **needs --yes after the user confirms**

End a code request that is still WAITING for the call via POST /v1/phone-lines/{id}/activations/{activationId}/cancel (no body), so a new phone_lines_activation_request can start right away. Answers `{ activation }` now TIMED_OUT with `failureReason: canceled_by_customer`, and fires the code_failed webhooks. 409 ACTIVATION_NOT_WAITING when the call was already captured (keep polling) or the request ended; 404 LINE_NOT_FOUND / ACTIVATION_NOT_FOUND. Requires `phone_lines:read` (ADMIN and up). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |
| `activationId` | string | yes | Activation (code request) id |

## `phone_lines_activation_get`

read-only

Read one code request via GET /v1/phone-lines/activations/{activationId}: its `status` and, once TRANSCRIBED, its `code`. Poll it after phone_lines_activation_request. `hasAudio: true` with `code: null` means the recording exists but had no readable code — phone_lines_activation_audio serves it. 404 ACTIVATION_NOT_FOUND. Requires `phone_lines:read` (ADMIN and up). An activation is `{ id, phoneLineId, status, code, failureReason, hasAudio, pollDeadline, … }`; status WAITING → CAPTURED → TRANSCRIBED (`code`), or TIMED_OUT / FAILED. The code is a credential: show it only to the user who asked. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `activationId` | string | yes | Activation (code request) id |

## `phone_lines_verification_get`

read-only

Read the workspace's account-holder verification via GET /v1/phone-lines/verification — the gate before buying a phone line. `status: NONE` means it was never started. Tenant-scoped credential only; OWNER only (phone_lines:purchase). Returns the verification state: `status` NONE \| PENDING_CONTACT \| NEEDS_DOCUMENT \| IN_REVIEW \| APPROVED \| REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW — a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).

No arguments.

## `phone_lines_verification_start`

write · **needs --yes after the user confirms**

Start the account-holder verification via POST /v1/phone-lines/verification with the holder's data AND identity document in one call; a code is then sent to each required contact channel (confirm them with phone_lines_verification_confirm_contact). While PENDING_CONTACT a new start REPLACES the current one (old codes die); 409 VERIFICATION_WRONG_STATE on IN_REVIEW/APPROVED/NEEDS_DOCUMENT, 403 VERIFICATION_REJECTED after a rejection. A CNPJ is checked against the public registry (400 REGISTRY_NOT_FOUND / REGISTRY_INACTIVE). Counts toward 10 submissions per hour per workspace (429 RATE_LIMITED). Tenant-scoped credential only; OWNER only (phone_lines:purchase). Returns the verification state: `status` NONE \| PENDING_CONTACT \| NEEDS_DOCUMENT \| IN_REVIEW \| APPROVED \| REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW — a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).

| argument | type | required | description |
|---|---|---|---|
| `documentType` | "CPF" \| "CNPJ" | yes | CPF (person) or CNPJ (company) |
| `documentNumber` | string | yes | The CPF/CNPJ number, punctuation allowed |
| `contactEmail` | string | yes | E-mail that receives a confirmation code |
| `contactWhatsapp` | string | yes | WhatsApp with country and area code, e.g. +55 11 99999-8888 |
| `document` | string | yes | Identity document as a base64 data URI (data:<mime>;base64,...): PDF, JPG, PNG or WEBP, at most 10 MB |
| `idempotencyKey` | string | yes | REQUIRED, sent as the Idempotency-Key header: any unique string up to 255 chars (e.g. a UUID). Reuse the SAME key when retrying the same request; the same key with a different body is 409 IDEMPOTENCY_KEY_REUSED. |

## `phone_lines_verification_confirm_contact`

write · **needs --yes after the user confirms**

Confirm one contact channel with the code it received via POST /v1/phone-lines/verification/contact/{channel}/confirm. Confirming the last required channel can move the status to APPROVED or IN_REVIEW. Codes expire in 10 min (400 CONTACT_CODE_EXPIRED) and allow 5 wrong attempts (429 CONTACT_CODE_TOO_MANY_ATTEMPTS); 400 CONTACT_CODE_INVALID is also the answer for an already-confirmed code — read phone_lines_verification_get to check. Tenant-scoped credential only; OWNER only (phone_lines:purchase). Returns the verification state: `status` NONE \| PENDING_CONTACT \| NEEDS_DOCUMENT \| IN_REVIEW \| APPROVED \| REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW — a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).

| argument | type | required | description |
|---|---|---|---|
| `channel` | "whatsapp" \| "email" | yes | Contact channel, lower-case in the path (the state lists it UPPERCASE) |
| `code` | string | yes | The code received on that channel |

## `phone_lines_verification_resend_contact`

write · **needs --yes after the user confirms**

Send a NEW code to one contact channel via POST /v1/phone-lines/verification/contact/{channel}/send (only while PENDING_CONTACT). 60 s cooldown per channel (429 CONTACT_CODE_COOLDOWN); the new code expires in 10 min. 400 CONTACT_CODE_NOT_REQUIRED when that channel is not required. Tenant-scoped credential only; OWNER only (phone_lines:purchase). Returns the verification state: `status` NONE \| PENDING_CONTACT \| NEEDS_DOCUMENT \| IN_REVIEW \| APPROVED \| REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW — a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).

| argument | type | required | description |
|---|---|---|---|
| `channel` | "whatsapp" \| "email" | yes | Contact channel, lower-case in the path (the state lists it UPPERCASE) |

## `phone_lines_verification_resend_document`

write · **needs --yes after the user confirms**

Send a new identity document via POST /v1/phone-lines/verification/document — only when `verification.document.status` is UNREADABLE or UNCLEAR, or `status` is NEEDS_DOCUMENT (409 VERIFICATION_WRONG_STATE otherwise). No Idempotency-Key. Counts toward 10 submissions per hour per workspace (429 RATE_LIMITED). Tenant-scoped credential only; OWNER only (phone_lines:purchase). Returns the verification state: `status` NONE \| PENDING_CONTACT \| NEEDS_DOCUMENT \| IN_REVIEW \| APPROVED \| REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW — a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).

| argument | type | required | description |
|---|---|---|---|
| `document` | string | yes | Identity document as a base64 data URI (data:<mime>;base64,...): PDF, JPG, PNG or WEBP, at most 10 MB |

## `phone_lines_activation_audio`

read-only

Locate the call RECORDING of one phone-line activation (GET /v1/phone-lines/activations/{activationId}/audio). Returns METADATA only — { activationId, available, contentType, contentLength, fileName, url, note } — never the audio bytes: the recording speaks the activation code, a credential, so download it outside the chat with the API key. 404 ACTIVATION_NOT_FOUND for an unknown id, another workspace's, one with no recording, or a returned/canceled line. Tenant-scoped credential only; phone_lines:read.

| argument | type | required | description |
|---|---|---|---|
| `activationId` | string | yes | Activation (code request) id |

## `phone_lines_webhooks_list`

read-only

List the workspace's PHONE-LINE webhooks via GET /v1/phone-lines/webhooks (oldest first) — the registry that receives phone_line.* events (purchase, activation code, renewal, suspension...), separate from the number webhooks of webhooks_list. Returns { webhooks: [{ id, name, url, events, active, lastDeliveryAt, lastStatusCode, createdAt }], events: [...] } — `events` is the catalogue of subscribable event names. The signing secret is never returned. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

No arguments.

## `phone_lines_webhooks_get`

read-only

Fetch ONE phone-line webhook via GET /v1/phone-lines/webhooks/{webhookId}. Returns { webhook: { id, name, url, events, active, lastDeliveryAt, lastStatusCode, createdAt } } — never the signing secret. Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Phone-line webhook id (from phone_lines_webhooks_list) |

## `phone_lines_webhooks_create`

write · **needs --yes after the user confirms**

Create a phone-line webhook via POST /v1/phone-lines/webhooks. Returns { webhook: { id, name, url, events, active, secret, createdAt } }. ⚠️ `secret` (starts with plwh_) signs every delivery (X-Pilot-Status-Signature) and is returned ONLY in this response: show it to the user ONCE, telling them to store it now — it can never be read again and there is no rotation (to change it, create a new webhook and delete the old one). Do not repeat it later in the conversation. Not idempotent: each call creates another webhook with another secret, so do not retry blindly. 400 INVALID_WEBHOOK for a non-https URL or an empty/unknown event list; 400 WEBHOOK_URL_REFUSED for an internal/private destination. AUDITED OVER OAUTH: with an OAuth/MCP connection the secret is returned to every role the tool allows (same rule as the dashboard), and each creation/rotation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). If that record cannot be written, a creation still succeeds but `secret` comes back null with secretWithheld: true and secretWithheldCode OAUTH_SECRET_AUDIT_UNAVAILABLE (rotate to get a new one), and a rotation is refused with 500 OAUTH_SECRET_AUDIT_UNAVAILABLE. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `url` | string | yes | https URL on a public address (an internal or private destination is 400 WEBHOOK_URL_REFUSED) |
| `events` | string[] | yes | Non-empty list of phone_line.* event names from the `events` catalogue of phone_lines_webhooks_list (e.g. ["phone_line.code_received"]), or ["*"] for every phone-line event |
| `name` | string | no | Display name, up to 100 characters; blank = the URL's hostname |

## `phone_lines_webhooks_update`

write · **needs --yes after the user confirms**

Update a phone-line webhook via PATCH /v1/phone-lines/webhooks/{webhookId}. Any subset of: name, url, events (REPLACES the whole list), active (false pauses deliveries without deleting, true resumes). Omitted fields stay as they are. The signing secret never changes and is never returned. Only a URL that changes is checked again (400 WEBHOOK_URL_REFUSED), so a webhook can always be paused. Returns { webhook }. Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Phone-line webhook id (from phone_lines_webhooks_list) |
| `name` | string | no | Display name, up to 100 characters; blank = the URL's hostname |
| `url` | string | no | https URL on a public address (an internal or private destination is 400 WEBHOOK_URL_REFUSED) |
| `events` | string[] | no | Non-empty list of phone_line.* event names from the `events` catalogue of phone_lines_webhooks_list (e.g. ["phone_line.code_received"]), or ["*"] for every phone-line event |
| `active` | boolean \| "true" \| "false" \| "1" \| "0" | no | false = pause deliveries, true = resume |

## `phone_lines_webhooks_delete`

write · **needs --yes after the user confirms**

PERMANENTLY delete a phone-line webhook via DELETE /v1/phone-lines/webhooks/{webhookId}. Irreversible: the webhook, its signing secret and its whole delivery history are removed, and its endpoint stops receiving phone_line.* events. To stop deliveries without losing it, prefer phone_lines_webhooks_update with active=false. Confirm with the user before calling unless they explicitly asked to delete. Returns { ok: true }. Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Phone-line webhook id (from phone_lines_webhooks_list) |

## `phone_lines_webhooks_deliveries_list`

read-only

List the latest deliveries of one phone-line webhook via GET /v1/phone-lines/webhooks/{webhookId}/deliveries, newest first. Returns { deliveries: [{ id, event, status (PENDING \| DELIVERED \| FAILED), attempts, responseStatus, lastError, createdAt, deliveredAt }] } — never the payload (read one delivery with phone_lines_webhooks_deliveries_get). Another workspace's webhook is 404 WEBHOOK_NOT_FOUND, the same as an unknown id. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Phone-line webhook id (from phone_lines_webhooks_list) |
| `limit` | integer | no | How many deliveries, 1–200 (default 50); anything else is 400 INVALID_LIMIT |

## `phone_lines_webhooks_deliveries_get`

read-only

Read ONE phone-line webhook delivery in full via GET /v1/phone-lines/webhooks/{webhookId}/deliveries/{deliveryId}: the list's fields plus the last attempt's durationMs and responseBody, and `payload` — the exact JSON string that was POSTed and signed, so it checks against the X-Pilot-Status-Signature the receiver got. ⚠️ A phone_line.code_received payload carries the line's ACTIVATION CODE: show it only to the user who asked for this delivery. 404 WEBHOOK_DELIVERY_NOT_FOUND for an unknown id, another workspace's delivery, or a delivery of another webhook. Tenant-scoped credential only; phone_lines:webhooks (ADMIN or OWNER). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `webhookId` | string | yes | Phone-line webhook id (from phone_lines_webhooks_list) |
| `deliveryId` | string | yes | Delivery id (from phone_lines_webhooks_deliveries_list) |
