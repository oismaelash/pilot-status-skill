# phone-lines

Commands of the `phone-lines` group. Run each with `pilot-status run <name> --json '<args>'`.

## `phone_lines_list`

read-only

List the workspace's phone lines (Brazilian landlines rented to receive WhatsApp verification calls), newest purchase first, via GET /v1/phone-lines. `includeClosed: true` adds finished lines (RETURNED, CANCELED). Not paginated. Returns `{ lines }`. Requires `phone_lines:read` (ADMIN and up). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `includeClosed` | boolean \| "true" \| "false" \| "1" \| "0" | no | true also lists RETURNED and CANCELED lines |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_get`

read-only

Get one phone line via GET /v1/phone-lines/{id}: status (ACTIVE, PAYMENT_PENDING, SUSPENDED, RETURNED, CANCELED), `currentPeriodEnd`, `cancelAtPeriodEnd`, price. 404 LINE_NOT_FOUND for an unknown line or another workspace's. Requires `phone_lines:read` (ADMIN and up). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_available`

read-only

Search numbers that can be bought right now in one Brazilian area code via GET /v1/phone-lines/available?ddd=11. Returns `{ ddd, totalAvailable, numbers: [{ number, display }], price, currency }` — `price` is the MONTHLY price of ONE line for this workspace and `number` is exactly what phone_lines_purchase takes. Every call spends the supplier's shared request budget: do not poll. Errors: 400 INVALID_AREA_CODE, 503 SUPPLIER_UNAVAILABLE. Requires `phone_lines:purchase` (OWNER only). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key).

| argument | type | required | description |
|---|---|---|---|
| `ddd` | string | yes | Two-digit Brazilian area code (DDD), e.g. 11 |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_purchase`

write · **needs --yes after the user confirms**

💳 BUY 1 to 10 phone lines via POST /v1/phone-lines — this CHARGES MONEY: each number is a monthly subscription charged now (wallet first, then the saved card). Numbers must come from phone_lines_available. Each number is bought on its own: answer 200 `{ results: [{ number, ok, lineId \| code, error }] }` — read EVERY item, one may fail while others are charged. Per-item money codes: PAYMENT_FAILED, PAYMENT_PROVIDER_ERROR (the card MAY have been charged — list lines before retrying), PURCHASE_NOT_COMPLETED (refunded to the wallet), PURCHASE_CONFIRMING (charged and still being confirmed: do NOT buy it again; in up to about 20 minutes it is in phone_lines_list or the amount is back in the wallet), REQUEST_ALREADY_PROCESSED (this idempotency key already ran for that number). A 400/403 means nothing was attempted (403 VERIFICATION_REQUIRED / VERIFICATION_REJECTED: run phone_lines_verification_* first). `idempotencyKey` is sent as the Idempotency-Key header; reuse the SAME value to retry safely after a timeout (a fresh UUID is generated when omitted). The preview reads phone_lines_available for each area code to show the price. Requires `phone_lines:purchase` (OWNER only). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `numbers` | string[] | yes | 1 to 10 numbers to buy, no duplicates |
| `idempotencyKey` | string | no | Idempotency-Key header; reuse it on a retry so nothing is bought twice |
| `acceptTerms` | boolean | no | true records that the user accepted the Phone Lines terms of use (section 13 of https://pilotstatus.com.br/terms#linhas-telefonicas) with this purchase. Omit it to buy without recording an acceptance; false is refused (400 TERMS_NOT_ACCEPTED, nothing bought). Only send true after the user has actually accepted the terms |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_cancel`

write · **needs --yes after the user confirms**

Cancel a phone line via DELETE /v1/phone-lines/{id}; answers `{ line }` as it is afterwards. An ACTIVE (paid) line is NOT refunded: it stays usable until `currentPeriodEnd` and comes back with `cancelAtPeriodEnd: true` (calling again is a no-op). ⚠️ An UNPAID line (PAYMENT_PENDING, SUSPENDED) is returned to the carrier NOW — irreversible, the number can never be bought back. 409 NOT_CANCELABLE for a finished line, 404 LINE_NOT_FOUND. The preview reads GET /v1/phone-lines/{id}. Requires `phone_lines:cancel` (OWNER only). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_activations_list`

read-only

List a line's verification-code requests, newest first, codes included, via GET /v1/phone-lines/{id}/activations. `limit` 1..100 (default 20). 404 LINE_NOT_FOUND. Requires `phone_lines:read` (ADMIN and up). An activation is `{ id, phoneLineId, status, code, failureReason, hasAudio, pollDeadline, … }`; status WAITING → CAPTURED → TRANSCRIBED (`code`), or TIMED_OUT / FAILED. The code is a credential: show it only to the user who asked. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |
| `limit` | integer | no | How many requests (1..100, default 20) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_activation_request`

write · **needs --yes after the user confirms**

Prepare a line to capture a NEW WhatsApp verification call via POST /v1/phone-lines/{id}/activations (no body). It does NOT place the call: after the 201 `{ activation }`, ask WhatsApp to verify the number BY CALL within 5 minutes (`pollDeadline`), then poll phone_lines_activation_get every few seconds until TRANSCRIBED (`code`), TIMED_OUT or FAILED; CAPTURED without `failureReason` means the code is still being read — keep polling. Errors: 404 LINE_NOT_FOUND; 409 LINE_NOT_ACTIVE; 409 ACTIVATION_IN_PROGRESS (cancel the waiting one with phone_lines_activation_cancel); 503 SUPPLIER_UNAVAILABLE. Requires `phone_lines:read` (ADMIN and up). An activation is `{ id, phoneLineId, status, code, failureReason, hasAudio, pollDeadline, … }`; status WAITING → CAPTURED → TRANSCRIBED (`code`), or TIMED_OUT / FAILED. The code is a credential: show it only to the user who asked. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_activation_cancel`

write · **needs --yes after the user confirms**

End a code request that is still WAITING for the call via POST /v1/phone-lines/{id}/activations/{activationId}/cancel (no body), so a new phone_lines_activation_request can start right away. Answers `{ activation }` now TIMED_OUT with `failureReason: canceled_by_customer`, and fires the code_failed webhooks. 409 ACTIVATION_NOT_WAITING when the call was already captured (keep polling) or the request ended; 404 LINE_NOT_FOUND / ACTIVATION_NOT_FOUND. Requires `phone_lines:read` (ADMIN and up). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |
| `activationId` | string | yes | Activation (code request) id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_activation_get`

read-only

Read one code request via GET /v1/phone-lines/activations/{activationId}: its `status` and, once TRANSCRIBED, its `code`. Poll it after phone_lines_activation_request. `hasAudio: true` with `code: null` means the recording exists but had no readable code — phone_lines_activation_audio serves it. 404 ACTIVATION_NOT_FOUND. Requires `phone_lines:read` (ADMIN and up). An activation is `{ id, phoneLineId, status, code, failureReason, hasAudio, pollDeadline, … }`; status WAITING → CAPTURED → TRANSCRIBED (`code`), or TIMED_OUT / FAILED. The code is a credential: show it only to the user who asked. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `activationId` | string | yes | Activation (code request) id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_verification_get`

read-only

Read the workspace's account-holder verification via GET /v1/phone-lines/verification — the gate before buying a phone line. `status: NONE` means it was never started. Tenant-scoped credential only; OWNER only (phone_lines:verify_holder). Returns the verification state: `status` NONE \| PENDING_CONTACT \| NEEDS_DOCUMENT \| IN_REVIEW \| APPROVED \| REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW — a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_verification_start`

write · **needs --yes after the user confirms**

Start the account-holder verification via POST /v1/phone-lines/verification with the holder's data AND identity document in one call; a code is then sent to each required contact channel (confirm them with phone_lines_verification_confirm_contact). While PENDING_CONTACT a new start REPLACES the current one (old codes die); 409 VERIFICATION_WRONG_STATE on IN_REVIEW/APPROVED/NEEDS_DOCUMENT, 403 VERIFICATION_REJECTED after a rejection. A CNPJ is checked against the public registry (400 REGISTRY_NOT_FOUND / REGISTRY_INACTIVE). Counts toward 10 submissions per hour per workspace (429 RATE_LIMITED). Tenant-scoped credential only; OWNER only (phone_lines:verify_holder). Returns the verification state: `status` NONE \| PENDING_CONTACT \| NEEDS_DOCUMENT \| IN_REVIEW \| APPROVED \| REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW — a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).

| argument | type | required | description |
|---|---|---|---|
| `documentType` | "CPF" \| "CNPJ" | yes | CPF (person) or CNPJ (company) |
| `documentNumber` | string | yes | The CPF/CNPJ number, punctuation allowed |
| `contactEmail` | string | yes | E-mail that receives a confirmation code |
| `contactWhatsapp` | string | yes | WhatsApp with country and area code, e.g. +55 11 99999-8888 |
| `document` | string | yes | Identity document as a base64 data URI (data:<mime>;base64,...): PDF, JPG, PNG or WEBP, at most 10 MB |
| `idempotencyKey` | string | yes | REQUIRED, sent as the Idempotency-Key header: any unique string up to 255 chars (e.g. a UUID). Reuse the SAME key when retrying the same request; the same key with a different body is 409 IDEMPOTENCY_KEY_REUSED. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_verification_confirm_contact`

write · **needs --yes after the user confirms**

Confirm one contact channel with the code it received via POST /v1/phone-lines/verification/contact/{channel}/confirm. Confirming the last required channel can move the status to APPROVED or IN_REVIEW. Codes expire in 10 min (400 CONTACT_CODE_EXPIRED) and allow 5 wrong attempts (429 CONTACT_CODE_TOO_MANY_ATTEMPTS); 400 CONTACT_CODE_INVALID is also the answer for an already-confirmed code — read phone_lines_verification_get to check. Tenant-scoped credential only; OWNER only (phone_lines:verify_holder). Returns the verification state: `status` NONE \| PENDING_CONTACT \| NEEDS_DOCUMENT \| IN_REVIEW \| APPROVED \| REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW — a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).

| argument | type | required | description |
|---|---|---|---|
| `channel` | "whatsapp" \| "email" | yes | Contact channel, lower-case in the path (the state lists it UPPERCASE) |
| `code` | string | yes | The code received on that channel |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_verification_resend_contact`

write · **needs --yes after the user confirms**

Send a NEW code to one contact channel via POST /v1/phone-lines/verification/contact/{channel}/send (only while PENDING_CONTACT). 60 s cooldown per channel (429 CONTACT_CODE_COOLDOWN); the new code expires in 10 min. 400 CONTACT_CODE_NOT_REQUIRED when that channel is not required. Tenant-scoped credential only; OWNER only (phone_lines:verify_holder). Returns the verification state: `status` NONE \| PENDING_CONTACT \| NEEDS_DOCUMENT \| IN_REVIEW \| APPROVED \| REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW — a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).

| argument | type | required | description |
|---|---|---|---|
| `channel` | "whatsapp" \| "email" | yes | Contact channel, lower-case in the path (the state lists it UPPERCASE) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_verification_resend_document`

write · **needs --yes after the user confirms**

Send a new identity document via POST /v1/phone-lines/verification/document — only when `verification.document.status` is UNREADABLE or UNCLEAR, or `status` is NEEDS_DOCUMENT (409 VERIFICATION_WRONG_STATE otherwise). No Idempotency-Key. Counts toward 10 submissions per hour per workspace (429 RATE_LIMITED). Tenant-scoped credential only; OWNER only (phone_lines:verify_holder). Returns the verification state: `status` NONE \| PENDING_CONTACT \| NEEDS_DOCUMENT \| IN_REVIEW \| APPROVED \| REJECTED, `canPurchase` (true on APPROVED or IN_REVIEW — a line can be bought), and `verification` (null on NONE; document number and contacts MASKED; channels in UPPERCASE: EMAIL/WHATSAPP).

| argument | type | required | description |
|---|---|---|---|
| `document` | string | yes | Identity document as a base64 data URI (data:<mime>;base64,...): PDF, JPG, PNG or WEBP, at most 10 MB |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_activation_audio`

read-only

Locate the call RECORDING of one phone-line activation (GET /v1/phone-lines/activations/{activationId}/audio). Returns METADATA only — { activationId, available, contentType, contentLength, fileName, url, note } — never the audio bytes: the recording speaks the activation code, a credential, so download it outside the chat with the API key. 404 ACTIVATION_NOT_FOUND for an unknown id, another workspace's, one with no recording, or a returned/canceled line. Tenant-scoped credential only; phone_lines:read.

| argument | type | required | description |
|---|---|---|---|
| `activationId` | string | yes | Activation (code request) id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_rename`

write · **needs --yes after the user confirms**

Name a phone line via PATCH /v1/phone-lines/{id} with body `{ name }`; answers `{ line }`. Trimmed; an empty string clears the name (the line shows its formatted number again). Over 60 characters is 400 INVALID_LINE_NAME; 404 LINE_NOT_FOUND. Any status. The previous name is replaced. Requires `phone_lines:read` (ADMIN and up). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |
| `name` | string | yes | New name, at most 60 characters; empty clears it |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_undo_cancel`

write · **needs --yes after the user confirms**

Undo a SCHEDULED cancellation of a paid line via POST /v1/phone-lines/{id}/undo-cancel; answers `{ line }` with `cancelAtPeriodEnd: false` — the line renews again. Only an ACTIVE line with `cancelAtPeriodEnd: true` qualifies: anything else is 409 NOT_SCHEDULED_FOR_CANCELLATION (a line already returned cannot come back). 404 LINE_NOT_FOUND. Moves no money. Requires `phone_lines:cancel` (OWNER only). Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Phone line id (from phone_lines_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_statement`

read-only

Read the wallet statement with the product of each entry via GET /v1/phone-lines/statement, newest first: `{ entries: [{ type, product (WHATSAPP \| PHONE_LINES), amount, balanceAfter, currency, reason, createdAt }] }` (money as 2-decimal strings). `limit` 1..500 (default 100). Requires `billing:read`. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `limit` | integer | no | Entries to return, 1..500 (default 100) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_billing_outlook`

read-only

Read who pays each open line's next renewal via GET /v1/phone-lines/billing/outlook: `{ balance, currency, hasCard, lookahead { days, lineCount, total, covered, short }, lines: [{ id, name, display, status, price, currency, currentPeriodEnd, cancelAtPeriodEnd, amountDue, nextRenewalPayer (WALLET \| CARD \| WALLET_AND_CARD \| UNCOVERED \| null) }] }`. `lookahead.short` true = the balance does not cover the renewals of the next days and there is no saved card. Money as 2-decimal strings. Requires `billing:read`. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_billing_charges`

read-only

List every charge of every phone line (purchase and renewals, any status), newest first, via GET /v1/phone-lines/billing/charges: `{ charges: [{ lineId, lineName, lineDisplay, periodStart, periodEnd, amount, currency, status (PENDING \| PAID \| FAILED \| REFUNDED), attempts, failureReason, nextRetryAt, paidAt, createdAt }], nextCursor }`. `limit` 1..50 (default 20); pass `nextCursor` back as `cursor`. 400 INVALID_CURSOR. Requires `billing:read`. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `limit` | integer | no | Charges per page, 1..50 (default 20) |
| `cursor` | string | no | The nextCursor of the previous page |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_billing_keep`

write · **needs --yes after the user confirms**

💳 Choose which UNPAID phone lines (PAYMENT_PENDING, SUSPENDED) to keep via POST /v1/phone-lines/billing/keep with body { lineIds, confirmToken? }: the listed lines are CHARGED now; every unpaid line NOT listed is RETURNED to the carrier now — irreversible. An empty list returns them all. Outcomes: renewed \| failed \| returned \| return_failed. 400 INVALID_SELECTION when an id is not an unpaid line of the workspace (get them from phone_lines_list). The confirm token is minted by the SERVER: the first call (no confirm_token) changes nothing and returns the server's preview as `confirmation_text`. Show it to the user VERBATIM and NEVER call the confirm step without their explicit OK. Answers 200 `{ results: [{ lineId, outcome }] }` — read EVERY item; with no unpaid line the answer is `{ results: [] }` and nothing is charged. Errors (`error` is "English \| Português"): 403 PERMISSION_DENIED (needs `phone_lines:purchase`, OWNER) \| BILLING_WRITE_NOT_ENABLED (the OWNER must enable billing:write on this key) \| DESTRUCTIVE_OPERATIONS_BLOCKED; 409 CONFIRMATION_TOKEN_USED \| CONFIRMATION_TOKEN_MISMATCH; 410 CONFIRMATION_TOKEN_EXPIRED; 429 RATE_LIMITED. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `lineIds` | string[] | yes | Unpaid line ids to keep and charge now; the rest are returned |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `phone_lines_billing_retry`

write · **needs --yes after the user confirms**

💳 PAY unpaid phone lines now (after a top-up) via POST /v1/phone-lines/billing/retry with body { lineId?, confirmToken? }: charges every unpaid line (PAYMENT_PENDING, SUSPENDED), or only `lineId` — wallet first, then the saved card. Outcomes: renewed \| failed \| skipped. 404 LINE_NOT_FOUND for a `lineId` outside the workspace. The confirm token is minted by the SERVER: the first call (no confirm_token) changes nothing and returns the server's preview as `confirmation_text`. Show it to the user VERBATIM and NEVER call the confirm step without their explicit OK. Answers 200 `{ results: [{ lineId, outcome }] }` — read EVERY item; with no unpaid line the answer is `{ results: [] }` and nothing is charged. Errors (`error` is "English \| Português"): 403 PERMISSION_DENIED (needs `phone_lines:purchase`, OWNER) \| BILLING_WRITE_NOT_ENABLED (the OWNER must enable billing:write on this key) \| DESTRUCTIVE_OPERATIONS_BLOCKED; 409 CONFIRMATION_TOKEN_USED \| CONFIRMATION_TOKEN_MISMATCH; 410 CONFIRMATION_TOKEN_EXPIRED; 429 RATE_LIMITED. Tenant-scoped credential only (403 NUMBER_SCOPE_NOT_ALLOWED for a number key). CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `lineId` | string | no | Only this line; omit to pay every unpaid line |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
