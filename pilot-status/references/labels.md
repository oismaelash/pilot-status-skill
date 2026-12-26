# labels

Commands of the `labels` group. Run each with `pilot-status run <name> --json '<args>'`.

## `labels_list`

read-only

List the WhatsApp labels of one number via GET /v1/numbers/{numberId}/labels → `{ labels, asOf }`. Each label is {labelId, name, color, predefined}; labelId is scoped to one number. Reads the provider's label mirror on every request (asOf is the snapshot instant; provider order is preserved). Needs `chat:read`. Official (Meta) numbers answer 400 NOT_SUPPORTED_FOR_META. Errors: 400 NOT_SUPPORTED_FOR_META on an official (Meta) number; 422 FEATURE_NOT_SUPPORTED when the connection type lacks this operation; 404 NUMBER_NOT_FOUND when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED; 429 RATE_LIMITED; 502 WHATSAPP_UPSTREAM_ERROR; 504 LABEL_TIMEOUT on a write (it may have been applied).

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) or legacy instance id — the {numberId} path segment |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `labels_create`

write · **needs --yes after the user confirms**

Create a WhatsApp label on one number via POST /v1/numbers/{numberId}/labels with `{ name, color? }` (name 1–100 chars, color 0–19). Returns 201 with the created label DTO. Not idempotent: pass idempotencyKey to make retries safe. Only some QR connection types support it (422 FEATURE_NOT_SUPPORTED otherwise); official numbers answer 400 NOT_SUPPORTED_FOR_META. WhatsApp refusals map to 422 LABEL_OPERATION_REJECTED. Needs `messages:send`. Errors: 400 NOT_SUPPORTED_FOR_META on an official (Meta) number; 422 FEATURE_NOT_SUPPORTED when the connection type lacks this operation; 404 NUMBER_NOT_FOUND when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED; 429 RATE_LIMITED; 502 WHATSAPP_UPSTREAM_ERROR; 504 LABEL_TIMEOUT on a write (it may have been applied).

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) or legacy instance id — the {numberId} path segment |
| `name` | string | yes | Label name (1–100 chars, trimmed) |
| `color` | integer | no | Optional WhatsApp palette index 0–19 |
| `idempotencyKey` | string | no | Optional Idempotency-Key header: retrying with the SAME key and body replays the first 2xx response |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `labels_update`

write · **needs --yes after the user confirms**

Rename and/or recolor a WhatsApp label via PATCH /v1/numbers/{numberId}/labels/{labelId} with at least one of `name` (1–100 chars) or `color` (0–19). Returns the updated label DTO. 404 LABEL_NOT_FOUND when the label does not exist on this number; provider refusals map to 422 LABEL_OPERATION_REJECTED. Only some QR connection types support it (422 FEATURE_NOT_SUPPORTED); official numbers answer 400 NOT_SUPPORTED_FOR_META. Needs `messages:send`.

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) or legacy instance id — the {numberId} path segment |
| `labelId` | string | yes | Label id, scoped to this number (from labels_list) |
| `name` | string | no | Label name (1–100 chars, trimmed) |
| `color` | integer | no | Optional WhatsApp palette index 0–19 |
| `idempotencyKey` | string | no | Optional Idempotency-Key header: retrying with the SAME key and body replays the first 2xx response |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `labels_delete`

write · **needs --yes after the user confirms**

DELETE a WhatsApp label from the account via DELETE /v1/numbers/{numberId}/labels/{labelId}. Irreversible: the label and every chat/message assignment disappear from the WhatsApp account (no local copy exists). Returns `{ deleted: true }`. 404 LABEL_NOT_FOUND when absent; a repeated delete without idempotencyKey answers 404, while the same key within 24 h replays the stored 200. Only some QR connection types support it (422 FEATURE_NOT_SUPPORTED); official numbers answer 400 NOT_SUPPORTED_FOR_META. Needs `messages:send` and is blocked for keys with destructive tools disabled (403 DESTRUCTIVE_OPERATIONS_BLOCKED).

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) or legacy instance id — the {numberId} path segment |
| `labelId` | string | yes | Label id, scoped to this number (from labels_list) |
| `idempotencyKey` | string | no | Optional Idempotency-Key header: retrying with the SAME key and body replays the first 2xx response |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `labels_chat_list`

read-only

List the labels attached to one chat via GET /v1/numbers/{numberId}/chats/{jid}/labels → `{ labels, asOf }` where each label also carries `knownSince` (read-back comes from Pilot's local state recorded for API writes, bounded by asOf). Each label is {labelId, name, color, predefined}; labelId is scoped to one number. The `jid` accepts an E.164 phone, a participantId, or a full @s.whatsapp.net / @g.us / @lid jid; 404 CHAT_NOT_FOUND when the chat is not stored for this number. Needs `chat:read`. Official (Meta) numbers answer 400 NOT_SUPPORTED_FOR_META. Errors: 400 NOT_SUPPORTED_FOR_META on an official (Meta) number; 422 FEATURE_NOT_SUPPORTED when the connection type lacks this operation; 404 NUMBER_NOT_FOUND when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED; 429 RATE_LIMITED; 502 WHATSAPP_UPSTREAM_ERROR; 504 LABEL_TIMEOUT on a write (it may have been applied).

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) or legacy instance id — the {numberId} path segment |
| `jid` | string | yes | Target chat: an E.164 phone, a participantId (bare digits), or a full jid ending in @s.whatsapp.net, @g.us (group) or @lid; URL-encoded here |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `labels_chat_attach`

write · **needs --yes after the user confirms**

Attach a label to a chat via POST /v1/numbers/{numberId}/chats/{jid}/labels/{labelId}. Returns `{ attached: true }`. `jid` accepts an E.164 phone, a participantId, or a full @s.whatsapp.net / @g.us / @lid jid; the chat need not exist in Pilot's store. Reversible with labels_chat_detach. Some QR connection types support it (422 FEATURE_NOT_SUPPORTED otherwise); official numbers answer 400 NOT_SUPPORTED_FOR_META. Needs `messages:send`.

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) or legacy instance id — the {numberId} path segment |
| `jid` | string | yes | Target chat: an E.164 phone, a participantId (bare digits), or a full jid ending in @s.whatsapp.net, @g.us (group) or @lid; URL-encoded here |
| `labelId` | string | yes | Label id, scoped to this number (from labels_list) |
| `idempotencyKey` | string | no | Optional Idempotency-Key header: retrying with the SAME key and body replays the first 2xx response |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `labels_chat_detach`

write · **needs --yes after the user confirms**

Remove a label from a chat via DELETE /v1/numbers/{numberId}/chats/{jid}/labels/{labelId}. Returns `{ attached: false }`. Reversible and not on the destructive list. Same `jid` grammar as labels_chat_attach. Some QR connection types support it (422 FEATURE_NOT_SUPPORTED otherwise); official numbers answer 400 NOT_SUPPORTED_FOR_META. Needs `messages:send`.

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) or legacy instance id — the {numberId} path segment |
| `jid` | string | yes | Target chat: an E.164 phone, a participantId (bare digits), or a full jid ending in @s.whatsapp.net, @g.us (group) or @lid; URL-encoded here |
| `labelId` | string | yes | Label id, scoped to this number (from labels_list) |
| `idempotencyKey` | string | no | Optional Idempotency-Key header: retrying with the SAME key and body replays the first 2xx response |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `labels_message_list`

read-only

List the labels attached to one message via GET /v1/numbers/{numberId}/messages/{messageId}/labels → `{ labels, asOf }` where each label also carries `knownSince` (read-back comes from Pilot's local state recorded for API writes, bounded by asOf). Each label is {labelId, name, color, predefined}; labelId is scoped to one number. `messageId` accepts the Pilot Status message id, the WhatsApp message id, or the outbound Message.id. Needs `chat:read`. Official (Meta) numbers answer 400 NOT_SUPPORTED_FOR_META; 404 MESSAGE_NOT_FOUND when the message does not belong to this number. Errors: 400 NOT_SUPPORTED_FOR_META on an official (Meta) number; 422 FEATURE_NOT_SUPPORTED when the connection type lacks this operation; 404 NUMBER_NOT_FOUND when the number is unknown or outside the credential's grant; 409 WHATSAPP_INSTANCE_NOT_CONNECTED; 429 RATE_LIMITED; 502 WHATSAPP_UPSTREAM_ERROR; 504 LABEL_TIMEOUT on a write (it may have been applied).

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) or legacy instance id — the {numberId} path segment |
| `messageId` | string | yes | Message: the Pilot Status message id, the WhatsApp message id, or the outbound Message.id (resolved to its stored message) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `labels_message_attach`

write · **needs --yes after the user confirms**

Attach a label to a message via POST /v1/numbers/{numberId}/messages/{messageId}/labels/{labelId}. Returns `{ attached: true }`. `messageId` accepts the Pilot Status message id, the WhatsApp message id, or the outbound Message.id; 404 MESSAGE_NOT_FOUND when unknown for this number, 409 MESSAGE_NOT_LABELABLE when the message has no WhatsApp id or chat yet. Reversible with labels_message_detach. Only some QR connection types support message labels (422 FEATURE_NOT_SUPPORTED); official numbers answer 400 NOT_SUPPORTED_FOR_META. Needs `messages:send`.

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) or legacy instance id — the {numberId} path segment |
| `messageId` | string | yes | Message: the Pilot Status message id, the WhatsApp message id, or the outbound Message.id (resolved to its stored message) |
| `labelId` | string | yes | Label id, scoped to this number (from labels_list) |
| `idempotencyKey` | string | no | Optional Idempotency-Key header: retrying with the SAME key and body replays the first 2xx response |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `labels_message_detach`

write · **needs --yes after the user confirms**

Remove a label from a message via DELETE /v1/numbers/{numberId}/messages/{messageId}/labels/{labelId}. Returns `{ attached: false }`. Reversible and not on the destructive list. Same `messageId` grammar as labels_message_attach. Some QR connection types support message labels (422 FEATURE_NOT_SUPPORTED otherwise); official numbers answer 400 NOT_SUPPORTED_FOR_META. Needs `messages:send`.

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) or legacy instance id — the {numberId} path segment |
| `messageId` | string | yes | Message: the Pilot Status message id, the WhatsApp message id, or the outbound Message.id (resolved to its stored message) |
| `labelId` | string | yes | Label id, scoped to this number (from labels_list) |
| `idempotencyKey` | string | no | Optional Idempotency-Key header: retrying with the SAME key and body replays the first 2xx response |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
