# subscription

Commands of the `subscription` group. Run each with `pilot-status run <name> --json '<args>'`.

## `subscription_extra_numbers_get`

read-only

Preview the cost of buying N extra WhatsApp number(s) via GET /v1/subscription/extra-numbers. It prices BUYING an extra slot and ignores the free slots the plan still has, so it is NOT the price of the next number: that is workspace_whoami `plan.nextNumber`. Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `quantity` | integer | no | How many extra numbers to preview (default 1) |

## `subscription_extra_numbers_add`

write · **needs --yes after the user confirms**

Purchase N extra WhatsApp number(s) via POST /v1/subscription/extra-numbers. FREE plans convert to On Demand and require confirm:true. Returns a checkout URL if no saved card. Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `quantity` | integer | no | How many extra numbers to buy (default 1) |
| `confirm` | boolean \| "true" \| "false" \| "1" \| "0" | no | Required (true) when the purchase converts a FREE plan to On Demand |

## `subscription_extra_numbers_remove`

write · **needs --yes after the user confirms**

SCHEDULE the return of N paid extra WhatsApp number slot(s) for the NEXT billing cycle via DELETE /v1/subscription/extra-numbers. Paid capacity is a 30-day entitlement: nothing changes this cycle (no refund) — you keep the slots until the period ends, and the reduction only applies at rollover, when the next cycle starts charging less. Editable: calling again overwrites the scheduled target; cancel with subscription_extra_numbers_cancel_scheduled. Deleting a number does NOT reduce paid capacity — it only frees the slot to reconnect another number. Returns 409 NUMBER_LIMIT_EXCEEDED if the target would drop below currently connected numbers. Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `quantity` | integer | no | How many extra number slots to schedule for release next cycle (default 1) |

## `subscription_extra_numbers_cancel_scheduled`

write · **needs --yes after the user confirms**

Cancel a previously scheduled paid extra-number capacity reduction via DELETE /v1/subscription/extra-numbers/schedule. The next cycle then keeps the current paid capacity. No-op if nothing is scheduled. Tenant-scoped API key required.

No arguments.
