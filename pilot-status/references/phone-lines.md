# phone-lines

Commands of the `phone-lines` group. Run each with `pilot-status run <name> --json '<args>'`.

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
