# billing

Commands of the `billing` group. Run each with `pilot-status run <name> --json '<args>'`.

## `billing_checkout`

write · **needs --yes after the user confirms**

Start a payment via POST /v1/billing/checkout. On purpose 'wallet_topup' `intent` is REQUIRED (what the money is for: 'phone_line', 'plan', 'extra_number' or 'credits'; ask the user if unsure, never guess): missing → 400 INTENT_REQUIRED, another value → 400 INTENT_INVALID. 'add_card' buys nothing, so `intent` is optional there (a value that is sent is still validated). purpose 'wallet_topup' (requires `amount`, in the account currency; missing or non-positive → 400 INVALID_AMOUNT) tops up the pre-paid wallet; purpose 'add_card' returns a hosted page to save a card on file. `method` (wallet_topup only): 'card' (default) returns a hosted checkout `url` — give it to the user to open in a browser; 'pix' (BRL workspaces only, otherwise 400 PIX_NOT_ELIGIBLE) returns { orderId, status: 'pending', amount, currency, pix: { transactionId, copyPaste, qrCode, expiresAt } } — show the user `copyPaste` (the Pix copy-and-paste code) to pay in their bank app. successUrl/cancelUrl only apply to card checkouts: sending them with method 'pix', or `method` with 'add_card', is 400 FIELD_NOT_APPLICABLE. NO charge happens until a human pays. Both wallet_topup methods return `orderId`: poll it with billing_topups_get to know when the wallet was credited. Account-level: requires full-account access (not available for a per-number connection); workspace OWNER. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `purpose` | "wallet_topup" \| "add_card" | yes | Payment kind: top up the wallet, or save a card |
| `intent` | "phone_line" \| "plan" \| "extra_number" \| "credits" | no | What the money is for (phone line, plan, extra number, or messaging credits). REQUIRED when purpose is 'wallet_topup'; optional on 'add_card' |
| `amount` | number | no | Amount to add to the wallet, in the account currency (required for wallet_topup) |
| `method` | "card" \| "pix" | no | wallet_topup only: 'card' (default, hosted checkout URL) or 'pix' (BRL only, returns a Pix copy-and-paste code and QR image) |
| `successUrl` | string | no | Card checkouts only: where to redirect the user after success (optional) |
| `cancelUrl` | string | no | Card checkouts only: where to redirect the user if they cancel (optional) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `billing_topups_get`

read-only

Read the status of a wallet top-up order via GET /v1/billing/topups/{topupId} — the `orderId` returned by billing_checkout (purpose 'wallet_topup', card or pix). Returns { topup: { id, status (pending \| paid \| expired \| failed), amount, currency, method (pix \| card), provider, createdAt, paidAt, expiresAt } }. `paid` means the wallet was credited. Read-only: it never asks the payment provider, so polling is cheap — but poll sparingly (every few seconds at most). A Pix past `expiresAt` that was not paid reads `expired`. 404 TOPUP_NOT_FOUND for an unknown id or another workspace's order. Account-level: requires full-account access (billing:read). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `topupId` | string | yes | Top-up order id (the `orderId` returned by billing_checkout) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `billing_wallet_get`

read-only

Read the workspace wallet via GET /v1/billing/wallet: `{ balance, currency, referralCredits: [{ amount, currency, status (HELD \| RELEASED \| REVERSED), releaseAt, releasedAt, reversedAt, createdAt }] }`. Money fields are 2-decimal strings (`"42.50"`, negative on debits); `currency` is the wallet currency. `referralCredits` are the workspace's own referral wallet credits (held ones enter the balance at `releaseAt`). Read-only: no ledger row ids, Stripe ids or provider internals. Account-level: requires a tenant-scoped credential with `billing:read` (ADMIN and up); 403 PERMISSION_DENIED \| NUMBER_SCOPE_NOT_ALLOWED. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `billing_wallet_transactions_list`

read-only

Read the workspace wallet ledger via GET /v1/billing/wallet/transactions, newest first: `{ transactions: [{ type, amount, currency, balanceAfter, product (WHATSAPP \| PHONE_LINES), createdAt }], nextCursor }`. Money fields are 2-decimal strings; `type` is TOPUP, MONTHLY_DEBIT, PURCHASE_DEBIT, REFUND, ADMIN_ADJUST, REFERRAL_CREDIT or REFERRAL_REVERSAL (referral entries are included). Keyset pagination: pass the previous response's `nextCursor` back as `cursor`; `nextCursor` is null on the last page. `product` filters like the dashboard statement (`WHATSAPP` = null product, `PHONE_LINES`); omit it for all. Read-only: no row ids, Stripe ids, metadata or provider internals. Errors (bilingual): 400 INVALID_QUERY (limit must be 1–100, product WHATSAPP or PHONE_LINES) \| INVALID_CURSOR; 403 PERMISSION_DENIED \| NUMBER_SCOPE_NOT_ALLOWED. Account-level: tenant-scoped credential with `billing:read` (ADMIN and up). All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `limit` | integer | no | Max transactions per page (1–100, default 50) |
| `cursor` | string | no | Opaque keyset cursor: the `nextCursor` of the previous response |
| `product` | "WHATSAPP" \| "PHONE_LINES" | no | Only this product's ledger entries; omit for all products |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `billing_card_get`

read-only

Read the workspace's saved card via GET /v1/billing/card: `{ hasCard, shared, brand, last4, expMonth, expYear }`. Display fields only — never the card number, payment method or customer ids. `shared: true` when charges fall back to the card of the workspace this one shares a card with. When the processor does not answer, `hasCard` stays true and the display fields are null. Account-level: tenant-scoped credential with `billing:read` (ADMIN and up); 403 PERMISSION_DENIED \| NUMBER_SCOPE_NOT_ALLOWED.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `billing_events_list`

read-only

Read the workspace billing timeline via GET /v1/billing/events, newest first: `{ events: [{ type, status, planType, amount, currency, billingInterval, occurredAt, phoneLine? { name, display } }], nextCursor }` (plan activations and renewals, card saved, top-ups, grace/suspension, phone-line charges and lifecycle, referral credits). `amount` is a 2-decimal string or null. Keyset pagination: pass `nextCursor` back as `cursor`; null on the last page. Errors (bilingual): 400 INVALID_QUERY (limit 1–100) \| INVALID_CURSOR. Account-level: tenant-scoped credential with `billing:read` (ADMIN and up); 403 PERMISSION_DENIED \| NUMBER_SCOPE_NOT_ALLOWED. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `limit` | integer | no | Max events per page (1–100, default 50) |
| `cursor` | string | no | Opaque keyset cursor: the `nextCursor` of the previous response |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `billing_invoices_list`

read-only

List the workspace invoices (one row per settled charge) via GET /v1/billing/invoices, newest first: `{ invoices: [{ id, kind, planType, phoneLine { name, display } \| null, periodStart, periodEnd, amount, currency, paidAt, paidWith (CARD \| WALLET \| PIX \| MIXED \| UNKNOWN), walletAmount, cardAmount, hasDocument }], nextCursor }`. Money fields are 2-decimal strings. Rows with `hasDocument: true` have a downloadable document: call billing_invoice_link_get with their `id`. Keyset pagination via `cursor` = previous `nextCursor`. Errors: 400 INVALID_QUERY (limit 1–50) \| INVALID_CURSOR. Account-level: tenant-scoped credential with `billing:read` (ADMIN and up); 403 PERMISSION_DENIED \| NUMBER_SCOPE_NOT_ALLOWED. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `limit` | integer | no | Max invoices per page (1–50, default 20) |
| `cursor` | string | no | Opaque keyset cursor: the `nextCursor` of the previous response |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `billing_invoice_link_get`

read-only

Get the hosted invoice or receipt URL of ONE invoice via GET /v1/billing/invoices/{id}/link: `{ url }`. `id` is an `id` from billing_invoices_list (a row with `hasDocument: true`). Errors (bilingual): 404 INVOICE_NOT_FOUND (not an invoice of this workspace) \| NO_DOCUMENT (paid only with wallet balance or Pix); 502 DOCUMENT_UNAVAILABLE (retry later). Account-level: tenant-scoped credential with `billing:read` (ADMIN and up); 403 PERMISSION_DENIED \| NUMBER_SCOPE_NOT_ALLOWED.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Invoice id from billing_invoices_list |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `billing_summary_get`

read-only

Read the workspace spend summary via GET /v1/billing/summary: `{ currency, timeZone, months: [{ month (YYYY-MM), total, products { PLAN, WALLET_MONTHLY, EXTRA_NUMBERS, PHONE_LINES, MESSAGE_PACKAGES }, walletTopups, walletUsed, walletRefunded, refunds, chargebacks }], truncated }`, newest month first. Amounts are 2-decimal strings; `total` is gross spend (top-ups are deposits, not spend); `truncated: true` means a lower bound. Errors: 400 INVALID_QUERY (months 1–12). Account-level: tenant-scoped credential with `billing:read` (ADMIN and up); 403 PERMISSION_DENIED \| NUMBER_SCOPE_NOT_ALLOWED.

| argument | type | required | description |
|---|---|---|---|
| `months` | integer | no | How many months back, current included (1–12, default 2) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
