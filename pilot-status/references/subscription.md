# subscription

Commands of the `subscription` group. Run each with `pilot-status run <name> --json '<args>'`.

## `subscription_get`

read-only

Read the workspace's current subscription state via GET /v1/subscription: `{ plan, status, interval, currentPeriodStart, currentPeriodEnd, billingMode, billsFromWallet, limits: { messages, numbers, baseNumbers, paidExtraNumbers, grantedExtraNumbers, scheduledPaidExtraNumbers }, usage: { messages, numbers }, inboundWebhooksPaused, walletBalance (2-decimal string), walletCurrency, currency, hasSavedCard, suspension: { suspendedAt, reason, settleable, dueCycleId, pastDueSince, pastDueBlockAt }, scheduledChange: { plan, interval, effectiveAt } \| null }`. `limits.messages` is the effective plan + package cap (`null` = unlimited); `currency` is the billing currency and `walletCurrency` the wallet's. Read-only; no Stripe ids or provider internals. Tenant-scoped API key required; needs `billing:read` (ADMIN and up): 403 PERMISSION_DENIED \| NUMBER_SCOPE_NOT_ALLOWED.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `subscription_extra_numbers_get`

read-only

Preview the cost of buying N extra WhatsApp number(s) via GET /v1/subscription/extra-numbers. It prices BUYING an extra slot and ignores the free slots the plan still has, so it is NOT the price of the next number: that is workspace_whoami `plan.nextNumber`. Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `quantity` | integer | no | How many extra numbers to preview (default 1) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `subscription_extra_numbers_add`

write · **needs --yes after the user confirms**

Purchase N extra WhatsApp number(s) via POST /v1/subscription/extra-numbers. ⚠️ This CHARGES MONEY immediately: wallet credits first, then the saved card. FREE plans convert to On Demand and require confirm:true (otherwise 409 CONFIRMATION_REQUIRED with `preview`). This route NEVER returns a checkout URL: without enough credits and with no usable saved card it answers 402 INSUFFICIENT_FUNDS (a card refusal answers 402 PAYMENT_FAILED); save a card first with billing_checkout purpose 'add_card'. If the plan has unused number slots it answers 409 UNUSED_CAPACITY_AVAILABLE. Returns { charged: true, plan, paidExtraNumbers, proratedTotal, currency, creditsUsed, cardCharged, monthlyTotalBRL }. Pass `idempotencyKey` (sent as the Idempotency-Key header): retrying with the SAME key and body within 24h replays the original result without charging again; two concurrent requests or an unrecognized replay can still charge. Errors: 400 INVALID_QUANTITY / IDEMPOTENCY_KEY_INVALID; 402 INSUFFICIENT_FUNDS / PAYMENT_FAILED; 403 PERMISSION_DENIED (needs billing:manage, OWNER) / BILLING_WRITE_NOT_ENABLED / NUMBER_SCOPE_NOT_ALLOWED; 409 CONFIRMATION_REQUIRED / UNUSED_CAPACITY_AVAILABLE / IDEMPOTENCY_KEY_REUSED / IDEMPOTENCY_KEY_IN_USE; 502 PAYMENT_PROVIDER_ERROR; 503 EXTRA_NUMBER_USD_NOT_CONFIGURED. Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `quantity` | integer | no | How many extra numbers to buy (default 1) |
| `confirm` | boolean \| "true" \| "false" \| "1" \| "0" | no | Required (true) when the purchase converts a FREE plan to On Demand |
| `idempotencyKey` | string | no | Optional Idempotency-Key header: any unique string up to 255 chars. Retrying with the SAME key and body within 24 hours returns the original purchase instead of charging again; a different body under the same key answers 409 IDEMPOTENCY_KEY_REUSED. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `subscription_extra_numbers_remove`

write · **needs --yes after the user confirms**

SCHEDULE the return of N paid extra WhatsApp number slot(s) for the NEXT billing cycle via DELETE /v1/subscription/extra-numbers. Paid capacity is a 30-day entitlement: nothing changes this cycle (no refund) — you keep the slots until the period ends, and the reduction only applies at rollover, when the next cycle starts charging less. Editable: calling again overwrites the scheduled target; cancel with subscription_extra_numbers_cancel_scheduled. Deleting a number does NOT reduce paid capacity — it only frees the slot to reconnect another number. Returns 409 NUMBER_LIMIT_EXCEEDED if the target would drop below currently connected numbers. Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `quantity` | integer | no | How many extra number slots to schedule for release next cycle (default 1) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `subscription_extra_numbers_cancel_scheduled`

write · **needs --yes after the user confirms**

Cancel a previously scheduled paid extra-number capacity reduction via DELETE /v1/subscription/extra-numbers/schedule. The next cycle then keeps the current paid capacity. No-op if nothing is scheduled. Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `subscription_plan_options`

read-only

List the plans the workspace can switch to and whether its WALLET can pay each one, via GET /v1/subscription/plan-options. Answers `{ currency, walletBalance, currentPlan, currentInterval, currentPeriodEnd, scheduledChange: { plan, interval, effectiveAt } \| null, options: [{ plan, interval, price, walletCanPay, blockedBy }] }` (`scheduledChange` = a lower plan scheduled for the end of the period; cancel it with subscription_plan_cancel_downgrade); money is a string with 2 decimals. `blockedBy` says why an option cannot be paid from the wallet (FEATURE_DISABLED, INSUFFICIENT_FUNDS, WALLET_CURRENCY_MISMATCH, DOWNGRADE_NOT_ALLOWED, SAME_PLAN). Read it before subscription_plan_subscribe. Needs `billing:read`; 403 PERMISSION_DENIED \| NUMBER_SCOPE_NOT_ALLOWED. Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `subscription_plan_subscribe`

write · **needs --yes after the user confirms**

💳 BILLING — buy or change the workspace plan via POST /v1/subscription/plan with body { plan, interval, method: "wallet" \| "card" \| "pix", confirmToken? }. method "wallet" MOVES MONEY FROM THE WALLET: the confirm token is minted by the SERVER: the first call (no confirm_token) changes nothing and returns the server's preview (amount, balance before and after, period, daily spend limit left) as `confirmation_text`. Show that text to the user VERBATIM. NEVER call the confirm step without the user's explicit OK; never confirm on your own. Card data must NEVER pass through the agent: method "card" returns a Stripe-hosted `checkoutUrl` for the user to open and pay (200 `{ method, plan, interval, amount, currency, checkoutUrl }`), and when the workspace already has an active card subscription the higher plan is upgraded in place with immediate proration — Stripe charges the saved card NOW, so the server answers 409 CONFIRMATION_REQUIRED with preview `action: "upgrade_plan"` and the second call must carry confirmToken. method "pix" (BRL only) returns the Pix copy-and-paste code and QR for the user to pay: 200 `{ method, plan, interval, amount, currency, pix: { transactionId, copyPaste, qrCode, expiresAt } }`; no token is needed because a human pays. Wallet answers 200 `{ plan, interval, paidWith, amountPaid, currency, walletBalanceAfter, currentPeriodEnd, idempotentReplay }` — idempotentReplay:true means the same confirmed purchase already ran: nothing was charged again. ALWAYS show the user the preview (amount, currency, wallet balance after, period start/end, spend limit remaining; for an upgrade the prorated charge on the saved card) BEFORE sending the token; never pass a token on the first call. Errors (`error` is "English \| Português"): 400 NO_BILLING_EMAIL \| PIX_NOT_ELIGIBLE (Pix is BRL only) \| VALIDATION_FAILED (`details.fields`) \| UNKNOWN_FIELDS; 402 INSUFFICIENT_FUNDS (`missing`, `currency`); 403 PERMISSION_DENIED \| BILLING_WRITE_NOT_ENABLED (the OWNER must enable billing:write on this key) \| FEATURE_DISABLED \| NUMBER_SCOPE_NOT_ALLOWED \| WALLET_SPEND_LIMIT_REACHED (daily cap per key; `remaining`, `currency`) \| CONFIRMATION_TOKEN_INVALID \| DESTRUCTIVE_OPERATIONS_BLOCKED (this key blocks sensitive operations; the OWNER can allow them on the key); 409 WALLET_CURRENCY_MISMATCH (`walletCurrency`, `planCurrency`) \| DOWNGRADE_NOT_ALLOWED (`scheduleSupported`, `availableAt: period_end`; schedule a lower plan with subscription_plan_schedule_downgrade) \| SAME_PLAN \| PLAN_CHANGE_REQUIRED (active card subscription; use method card) \| CONFIRMATION_TOKEN_USED \| CONFIRMATION_TOKEN_MISMATCH (send exactly the preview's arguments); 410 CONFIRMATION_TOKEN_EXPIRED (preview again and ask again); 429 RATE_LIMITED (10/min, 50/day per tenant; wait `retryAfterSeconds`); 500 CHECKOUT_FAILED \| 502 PLAN_CHANGE_FAILED (card processor); 503 CONFIRMATION_STORE_UNAVAILABLE \| TRY_AGAIN (another purchase with this key is running) — nothing charged; retry later. Read subscription_plan_options first. Needs `billing:plan:pay_wallet` (OWNER, ADMIN) for wallet and `billing:manage` (OWNER) for card/Pix. Tenant-scoped API key required. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `plan` | "STARTER" \| "BASIC" \| "PREMIUM" \| "ENTERPRISE" | yes | Target plan |
| `interval` | "month" \| "year" | yes | Billing interval |
| `method` | "wallet" \| "card" \| "pix" | yes | Payment method: "wallet" (balance), "card" (hosted checkout URL or in-place Stripe upgrade) or "pix" (BRL only) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `subscription_plan_schedule_downgrade`

write · **needs --yes after the user confirms**

💳 BILLING — changes the plan at the end of the paid period. Schedules a LOWER plan via POST /v1/subscription/plan/downgrade with body { plan, interval, confirmToken? }; nothing is charged now, and upgrades use subscription_plan_subscribe. The preview shows the current plan, the new plan, interval, `effectiveAt` and `chargedNow` (0.00). Answers 200 `{ scheduled: true, plan, interval, effectiveAt }`. 409 NOT_A_DOWNGRADE (not lower than the current plan, or no paid period) \| NUMBER_LIMIT_EXCEEDED (`currentNumberCount`, `maxNumbers`: disconnect numbers first). The confirm token is minted by the SERVER: the first call (no confirm_token) changes nothing and returns the server's preview as `confirmation_text`. Show it to the user VERBATIM and NEVER call the confirm step without their explicit OK; never pass a token on the first call. Errors (`error` is "English \| Português"): 403 PERMISSION_DENIED (needs `billing:manage`, OWNER) \| BILLING_WRITE_NOT_ENABLED (the OWNER must enable billing:write on this key) \| NUMBER_SCOPE_NOT_ALLOWED \| CONFIRMATION_TOKEN_INVALID \| DESTRUCTIVE_OPERATIONS_BLOCKED (this key blocks sensitive operations; the OWNER can allow them on the key); 409 CONFIRMATION_TOKEN_USED \| CONFIRMATION_TOKEN_MISMATCH; 410 CONFIRMATION_TOKEN_EXPIRED (preview again and ask again); 400 VALIDATION_FAILED \| UNKNOWN_FIELDS; 429 RATE_LIMITED (10/min, 50/day per tenant; wait `retryAfterSeconds`); 503 CONFIRMATION_STORE_UNAVAILABLE (nothing changed; retry later). Tenant-scoped API key required. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `plan` | "STARTER" \| "BASIC" \| "PREMIUM" \| "ENTERPRISE" | yes | Target (lower) plan |
| `interval` | "month" \| "year" | yes | Billing interval of the new plan |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `subscription_plan_cancel_downgrade`

write · **needs --yes after the user confirms**

💳 BILLING — cancels the plan change scheduled for the end of the paid period, so the current plan keeps renewing. DELETE /v1/subscription/plan/downgrade with body { confirmToken? }. The preview shows the scheduled change it would cancel. Answers 200 `{ scheduledChange: null }`; 404 NO_SCHEDULED_CHANGE when nothing is scheduled. The confirm token is minted by the SERVER: the first call (no confirm_token) changes nothing and returns the server's preview as `confirmation_text`. Show it to the user VERBATIM and NEVER call the confirm step without their explicit OK; never pass a token on the first call. Errors (`error` is "English \| Português"): 403 PERMISSION_DENIED (needs `billing:manage`, OWNER) \| BILLING_WRITE_NOT_ENABLED (the OWNER must enable billing:write on this key) \| NUMBER_SCOPE_NOT_ALLOWED \| CONFIRMATION_TOKEN_INVALID \| DESTRUCTIVE_OPERATIONS_BLOCKED (this key blocks sensitive operations; the OWNER can allow them on the key); 409 CONFIRMATION_TOKEN_USED \| CONFIRMATION_TOKEN_MISMATCH; 410 CONFIRMATION_TOKEN_EXPIRED (preview again and ask again); 400 VALIDATION_FAILED \| UNKNOWN_FIELDS; 429 RATE_LIMITED (10/min, 50/day per tenant; wait `retryAfterSeconds`); 503 CONFIRMATION_STORE_UNAVAILABLE (nothing changed; retry later). Tenant-scoped API key required. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `subscription_cancel`

write · **needs --yes after the user confirms**

🗓️ BILLING — cancels the workspace's Stripe subscription AT THE END OF THE PAID PERIOD via POST /v1/subscription/cancel with body { reason?, confirmToken? }. The plan does not renew; the current paid period is kept. The preview shows the current plan, the period end, `cancelAtPeriodEnd` and the reason. Answers 200 `{ canceled: true, plan, currentPeriodEnd, cancelAtPeriodEnd: true }`. 404 NO_SUBSCRIPTION; 400 FREE_PLAN_NOT_CANCELABLE \| NOT_STRIPE_SUBSCRIPTION (wallet/Pix plans cannot be cancelled or reactivated through the API) \| VALIDATION_FAILED (`details.fields`) \| UNKNOWN_FIELDS; 409 ALREADY_CANCELLED. Undo before the period ends with subscription_reactivate. The confirm token is minted by the SERVER: the first call (no confirm_token) changes nothing and returns the server's preview as `confirmation_text`. Show it to the user VERBATIM and NEVER call the confirm step without their explicit OK; never pass a token on the first call. Errors (`error` is "English \| Português"): 403 PERMISSION_DENIED (needs `billing:manage`, OWNER) \| BILLING_WRITE_NOT_ENABLED (the OWNER must enable billing:write on this key) \| NUMBER_SCOPE_NOT_ALLOWED \| CONFIRMATION_TOKEN_INVALID \| DESTRUCTIVE_OPERATIONS_BLOCKED (this key blocks sensitive operations; the OWNER can allow them on the key); 409 CONFIRMATION_TOKEN_USED \| CONFIRMATION_TOKEN_MISMATCH; 410 CONFIRMATION_TOKEN_EXPIRED (preview again and ask again); 400 VALIDATION_FAILED \| UNKNOWN_FIELDS; 429 RATE_LIMITED (10/min, 50/day per tenant; wait `retryAfterSeconds`); 503 CONFIRMATION_STORE_UNAVAILABLE (nothing changed; retry later). Tenant-scoped API key required. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `reason` | string | no | Optional reason for cancelling (recorded with the billing event; never logged) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `subscription_reactivate`

write · **needs --yes after the user confirms**

Undo a subscription cancellation before the period ends: reactivates a Stripe subscription marked CANCELLED via DELETE /v1/subscription/cancel (no body, no confirm token — it reverses a cancellation). Answers 200 `{ reactivated: true, plan, status: "ACTIVE", currentPeriodEnd, cancelAtPeriodEnd: false }`. Errors (`error` is "English \| Português"): 404 NO_SUBSCRIPTION; 400 FREE_PLAN_NOT_CANCELABLE \| NOT_STRIPE_SUBSCRIPTION (wallet/Pix plans cannot be reactivated through the API); 409 NOT_CANCELLED; 403 PERMISSION_DENIED (needs `billing:manage`, OWNER) \| BILLING_WRITE_NOT_ENABLED (the OWNER must enable billing:write on this key) \| NUMBER_SCOPE_NOT_ALLOWED; 429 RATE_LIMITED (10/min, 50/day per tenant; wait `retryAfterSeconds`). Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
