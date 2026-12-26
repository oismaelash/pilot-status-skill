# chats

Commands of the `chats` group. Run each with `pilot-status run <name> --json '<args>'`.

## `contacts_list`

read-only

List the address book of one WhatsApp number via GET /v1/numbers/{id}/contacts. `search` filters by name or phone; paginated with page/pageSize like conversations_list. Returns `{ contacts, total, page, pageSize }`, each contact `{ phone, participantId, name, whatsappName }` — phone is the number in E.164 (null when WhatsApp hasn't exposed it; a legacy `<id>@lid` value may still appear there and is deprecated); participantId is the contact's opaque, stable id (bare digits, null when unknown) — pass it as {phone} when the phone is unknown; name is the best resolved name; whatsappName is the contact's WhatsApp push name (null if none). QR Code numbers ONLY: an official (Meta) number answers 422 FEATURE_NOT_SUPPORTED — no retry fixes it. Errors: 404 when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED. Requires `chat:read`.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id (from numbers_list) that owns the chat |
| `search` | string | no | Free-text filter on the contact's name or phone |
| `page` | integer | no | 1-based page number |
| `pageSize` | integer | no | items per page (max 200) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `contacts_get`

read-only

Get ONE contact via GET /v1/numbers/{id}/contacts/{phone}: `{ contact, inAddressBook }`, where contact is `{ phone, participantId, name, whatsappName }` — phone is the number in E.164 (null when WhatsApp hasn't exposed it; a legacy `<id>@lid` value may still appear there and is deprecated); participantId is the contact's opaque, stable id (bare digits, null when unknown) — pass it as {phone} when the phone is unknown; name is the best resolved name; whatsappName is the contact's WhatsApp push name (null if none). inAddressBook is false when the phone is not in the number's address book but is on WhatsApp. 404 when the contact is not found. QR Code numbers ONLY: an official (Meta) number answers 422 FEATURE_NOT_SUPPORTED — no retry fixes it. Errors: 404 when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED. Requires `chat:read`.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id (from numbers_list) that owns the chat |
| `phone` | string | yes | The contact: a phone in E.164 (the leading + is optional), e.g. +5511999998888, or the contact's participantId (bare digits, e.g. 12345678901234) when the phone is unknown. `<id>@lid` is still accepted but deprecated. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `contacts_picture`

read-only

Get a contact's WhatsApp profile picture via GET /v1/numbers/{id}/contacts/{phone}/picture: `{ phone, participantId, url }` (url is temporary). 404 when the contact has no (visible) picture. QR Code numbers ONLY: an official (Meta) number answers 422 FEATURE_NOT_SUPPORTED — no retry fixes it. Errors: 404 when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED. Requires `chat:read`.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id (from numbers_list) that owns the chat |
| `phone` | string | yes | The contact: a phone in E.164 (the leading + is optional), e.g. +5511999998888, or the contact's participantId (bare digits, e.g. 12345678901234) when the phone is unknown. `<id>@lid` is still accepted but deprecated. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `contacts_block`

write · **needs --yes after the user confirms**

Block a contact on one WhatsApp number via POST /v1/numbers/{id}/contacts/{phone}/block: they can no longer message or call that number. Undo with contacts_unblock. Returns `{ phone, participantId, blocked: true }` and fires the `contact.blocked` webhook. Works on QR Code and official (Meta) numbers; some QR Code connections do not support it (422 FEATURE_NOT_SUPPORTED). On an official number WhatsApp only allows blocking someone who messaged it in the last 24 hours (422 CONTACT_NOT_ELIGIBLE); 400 CANNOT_BLOCK_SELF; 409 BLOCKLIST_FULL (64,000). Errors: 404 when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED; 429 RATE_LIMITED (per-number limit, wait a minute); 502 PROVIDER_REJECTED. Requires `contacts:manage` (AGENT and up).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id (from numbers_list) that owns the chat |
| `phone` | string | yes | The contact: a phone in E.164 (the leading + is optional), e.g. +5511999998888, or the contact's participantId (bare digits, e.g. 12345678901234) when the phone is unknown. `<id>@lid` is still accepted but deprecated. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `contacts_unblock`

write · **needs --yes after the user confirms**

Unblock a contact on one WhatsApp number via DELETE /v1/numbers/{id}/contacts/{phone}/block. Returns `{ phone, participantId, blocked: false }` and fires the `contact.unblocked` webhook. Works on QR Code and official (Meta) numbers; some QR Code connections do not support it (422 FEATURE_NOT_SUPPORTED). On an official number WhatsApp only allows blocking someone who messaged it in the last 24 hours (422 CONTACT_NOT_ELIGIBLE); 400 CANNOT_BLOCK_SELF; 409 BLOCKLIST_FULL (64,000). Errors: 404 when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED; 429 RATE_LIMITED (per-number limit, wait a minute); 502 PROVIDER_REJECTED. Requires `contacts:manage` (AGENT and up).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id (from numbers_list) that owns the chat |
| `phone` | string | yes | The contact: a phone in E.164 (the leading + is optional), e.g. +5511999998888, or the contact's participantId (bare digits, e.g. 12345678901234) when the phone is unknown. `<id>@lid` is still accepted but deprecated. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `chats_archive`

write · **needs --yes after the user confirms**

Archive a chat (contact or group) on one WhatsApp number via POST /v1/numbers/{id}/chats/{jid}/archive — it moves to the Archived list on the paired phone. Undo with chats_unarchive. Returns `{ success, numberId, provider, jid, phone, participantId, isGroup, archived: true, occurredAt }` (jid is deprecated; use phone or participantId) and fires the `chat.archived` webhook. QR Code numbers ONLY: an official (Meta) number answers 422 NOT_AVAILABLE_FOR_OFFICIAL_NUMBERS (Meta has no archive API), and some QR Code connections do not support it (422 FEATURE_NOT_SUPPORTED) — no retry fixes either. Errors: 404 when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED; 429 RATE_LIMITED (per-number limit, wait a minute); 502 PROVIDER_REJECTED. Requires `contacts:manage` (AGENT and up).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id (from numbers_list) that owns the chat |
| `jid` | string | yes | The chat: an E.164 phone, the contact's participantId (bare digits, e.g. 12345678901234), or a full jid ending in @s.whatsapp.net or @g.us (group). `<id>@lid` is still accepted but deprecated. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `chats_unarchive`

write · **needs --yes after the user confirms**

Unarchive a chat on one WhatsApp number via DELETE /v1/numbers/{id}/chats/{jid}/archive. Returns `{ success, numberId, provider, jid, phone, participantId, isGroup, archived: false, occurredAt }` (jid is deprecated) and fires the `chat.unarchived` webhook. QR Code numbers ONLY: an official (Meta) number answers 422 NOT_AVAILABLE_FOR_OFFICIAL_NUMBERS (Meta has no archive API), and some QR Code connections do not support it (422 FEATURE_NOT_SUPPORTED) — no retry fixes either. Errors: 404 when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED; 429 RATE_LIMITED (per-number limit, wait a minute); 502 PROVIDER_REJECTED. Requires `contacts:manage` (AGENT and up).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | WhatsApp number id (from numbers_list) that owns the chat |
| `jid` | string | yes | The chat: an E.164 phone, the contact's participantId (bare digits, e.g. 12345678901234), or a full jid ending in @s.whatsapp.net or @g.us (group). `<id>@lid` is still accepted but deprecated. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
