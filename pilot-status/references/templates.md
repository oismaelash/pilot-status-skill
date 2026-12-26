# templates

Commands of the `templates` group. Run each with `pilot-status run <name> --json '<args>'`.

## `templates_list`

read-only

List message templates for the key's WhatsApp number via GET /v1/templates. Each item includes `source` (META \| PILOT_STATUS), `metaStatus` (APPROVED \| PENDING \| REJECTED \| DISABLED \| …, null for non-Meta), `metaLanguage` and `sendable`. IMPORTANT: only `sendable: true` templates can actually be used with messages_send — on a Meta Cloud API number that means a META template APPROVED by Meta; PENDING/REJECTED Meta templates and non-Meta (PILOT_STATUS) templates are NOT sendable on a Meta number. Do not present a template as usable unless it is sendable. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `templates_create`

write · **needs --yes after the user confirms**

Create a message template via POST /v1/templates. The template is scoped to the key's WhatsApp number (and submitted to Meta for Meta numbers). You MUST pass an `examples` value for every {{variable}} in the body (media headers are URL-only via header.url). 400 TEMPLATE_PERMISSION_DENIED: the business account has no permission to create or update message templates (check business verification, payment method and account restrictions; do not retry unchanged). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `name` | string | yes | Template name (letters/numbers; separators become _) |
| `category` | "OTP" \| "UTILITY" \| "MARKETING" | no | Template category (default UTILITY) |
| `body` | string | yes | Template body — plain text with {{name}} variables, or the full template JSON supporting: header (TEXT, or media IMAGE/VIDEO/DOCUMENT — media is accepted ONLY as a URL via header.url; base64 is NOT supported through MCP, it is exclusive to the REST API), body text with {{name}} variables, footer, and buttons of type QUICK_REPLY, URL (static or dynamic with a {{1}} suffix), PHONE_NUMBER and COPY_CODE (up to 10 buttons total; at most 2 URL and 1 PHONE_NUMBER; on a QR (non-Meta) number at most ONE copy button per template — PAYMENT_REQUEST (Pix) or COPY_CODE, not both (TEMPLATE_QR_SINGLE_COPY_BUTTON)). An `examples` object is required, with one example per variable. |
| `examples` | object | yes | Required. Example values keyed by variable name — one non-empty example per `{{var}}` used anywhere in the body/header/buttons (e.g. { "name": "Alice", "1": "https://ex.co/x" }). Pass {} only when the body has no variables. The API rejects (TEMPLATE_EXAMPLES_REQUIRED) if any variable is missing an example. |
| `variables` | string[] | no | Variable names (auto-derived from body if omitted) |
| `language` | string | no | Meta language code, e.g. pt_BR (default pt_BR) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `templates_get`

read-only

Fetch a single template by id via GET /v1/templates/{id}. Returns `source`, `metaStatus`, `metaLanguage` and `sendable` — only `sendable: true` templates can be used with messages_send (on a Meta number, a META template APPROVED by Meta). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Template id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `templates_insights`

read-only

Meta's analytics for one template via GET /v1/templates/{id}/insights: sent/delivered/read `totals` (read rate = read / delivered), button `clicks` ({ type, buttonContent, count }) and a `daily` series ({ date: YYYY-MM-DD, sent, delivered, read }) over the last 7, 30 or 90 days (default 30), plus the template's name, status, category, language and qualityScore. Only META templates have insights: a non-Meta template fails with 409 TEMPLATE_NOT_ON_META, and WhatsApp Business App / coexistence accounts fail with 422 TEMPLATE_INSIGHTS_UNAVAILABLE_SMB (Meta provides no insights there — tell the user, do not retry). The first call may enable template insights on the WABA at Meta. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Template id |
| `days` | 7 \| 30 \| 90 | no | Window in days: 7, 30 (default) or 90 |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `templates_update`

write · **needs --yes after the user confirms**

Update a template's body via PUT /v1/templates/{id} (re-submits to Meta for Meta numbers). You MUST pass an `examples` value for every {{variable}} in the new body (media headers are URL-only via header.url). 400 TEMPLATE_PERMISSION_DENIED: the business account has no permission to create or update message templates (check business verification, payment method and account restrictions; do not retry unchanged). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Template id |
| `body` | string | yes | Template body — plain text with {{name}} variables, or the full template JSON supporting: header (TEXT, or media IMAGE/VIDEO/DOCUMENT — media is accepted ONLY as a URL via header.url; base64 is NOT supported through MCP, it is exclusive to the REST API), body text with {{name}} variables, footer, and buttons of type QUICK_REPLY, URL (static or dynamic with a {{1}} suffix), PHONE_NUMBER and COPY_CODE (up to 10 buttons total; at most 2 URL and 1 PHONE_NUMBER; on a QR (non-Meta) number at most ONE copy button per template — PAYMENT_REQUEST (Pix) or COPY_CODE, not both (TEMPLATE_QR_SINGLE_COPY_BUTTON)). An `examples` object is required, with one example per variable. |
| `examples` | object | yes | Required. Example values keyed by variable name — one non-empty example per `{{var}}` used anywhere in the body/header/buttons (e.g. { "name": "Alice", "1": "https://ex.co/x" }). Pass {} only when the body has no variables. The API rejects (TEMPLATE_EXAMPLES_REQUIRED) if any variable is missing an example. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `templates_submit`

write · **needs --yes after the user confirms**

Submit a template to Meta for approval via POST /v1/templates/{id}/submit — the dashboard's "Submit to Meta". Use it for a PILOT_STATUS template (never sent to Meta) or to re-submit a REJECTED one. The target is the key's (or selected) WhatsApp number, which must be a Meta Cloud API number with a WABA (otherwise 422 TEMPLATE_REQUIRES_META_NUMBER). Returns the template (source META, usually metaStatus PENDING) plus metaTemplateId; Meta reviews asynchronously, so check later with templates_get or templates_sync. Typed refusals: 400 with a code naming the problem (e.g. TEMPLATE_URL_BLOCKED, TEMPLATE_BUTTON_INVALID, META_API_ERROR — fix the template, do not retry unchanged), 409 TEMPLATE_NOT_EDITABLE (Meta no longer accepts edits in its current status). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Template id |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `templates_sync`

write · **needs --yes after the user confirms**

Sync the template catalogue from Meta via POST /v1/templates/sync — the dashboard's "Sync from Meta". Pulls every template of the number's WABA, creating missing ones and updating status, category and content of existing ones (e.g. a PENDING template that Meta has since APPROVED). Returns { created, updated }. The number must be a Meta Cloud API number with a WABA (otherwise 422 TEMPLATE_REQUIRES_META_NUMBER). 429 TEMPLATE_SYNC_IN_PROGRESS while another sync of the same number runs — wait (up to 120 s) instead of retrying in a loop. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `templates_delete`

write · **needs --yes after the user confirms**

Delete a template by id via DELETE /v1/templates/{id}. For a Meta template this deletes it ON META too — by NAME, so every language version of that name on the WABA — and it is IRREVERSIBLE (Meta blocks reusing the name for about 30 days). The preview (DELETE /v1/templates/{id}?dry_run=true) says what will be deleted, on which WABA and through which number. If Meta refuses the deletion the execution fails with HTTP 409 META_TEMPLATE_DELETE_REFUSED and NOTHING is deleted — report it, do not retry blindly. Number-scoped API key required. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Template id |
| `force_local_delete` | boolean | no | Escape hatch for an orphaned local row: delete Pilot Status' copy even though Meta refused. The template SURVIVES on Meta (still consuming quota, name still reserved) and a later sync may bring the row back. Only set this after the user has seen the 409 and explicitly asked for a local-only delete. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
