# conversations

Commands of the `conversations` group. Run each with `pilot-status run <name> --json '<args>'`.

## `conversations_list`

read-only

List conversations for the key's WhatsApp number via GET /v1/conversations, ordered by last message. Read one with messages_history: pass its `id` as `conversationId`, or a group's `groupId` (null when it is not a group). Supports startDate/endDate (ISO-8601, filter by last-message time) and page/pageSize. Optional filters: archived, pinned, unread (true\|false), type (direct\|group\|newsletter) and search (2-100 chars, matches name or phone); a bad value answers 400 INVALID_FILTER. Returns empty when the number's privacy mode is RELAY_ONLY; respects the STORE_X_DAYS retention window. Number-scoped API key required. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `startDate` | string | no | inclusive lower bound (ISO-8601) |
| `endDate` | string | no | inclusive upper bound (ISO-8601) |
| `page` | integer | no | 1-based page number |
| `pageSize` | integer | no | items per page (max 200) |
| `archived` | boolean \| "true" \| "false" \| "1" \| "0" | no | Only archived (true) or only not archived (false) |
| `pinned` | boolean \| "true" \| "false" \| "1" \| "0" | no | Only pinned (true) or only not pinned (false) |
| `unread` | boolean \| "true" \| "false" \| "1" \| "0" | no | Only with unread messages (true) or none unread (false) |
| `type` | "direct" \| "group" \| "newsletter" | no | Conversation type |
| `search` | string | no | Name or phone, 2-100 characters |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `conversations_update`

write · **needs --yes after the user confirms**

Change the Pilot Status state of ONE conversation of the key's number via PATCH /v1/conversations/{id} (id from conversations_list). Body: at least one of archived, pinned, unread, cleared, deleted (booleans; true sets, false undoes). Local state only: nothing changes on the phone. Returns { id, archivedAt, pinnedAt, clearedAt, deletedAt, unreadCount }. Errors: 400 INVALID_BODY / UNKNOWN_FIELDS, 404 CONVERSATION_NOT_FOUND, 409 PIN_LIMIT_REACHED (at most 3 pinned per number). Number-scoped API key required (messages:send).

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Conversation id from conversations_list |
| `archived` | boolean \| "true" \| "false" \| "1" \| "0" | no |  |
| `pinned` | boolean \| "true" \| "false" \| "1" \| "0" | no |  |
| `unread` | boolean \| "true" \| "false" \| "1" \| "0" | no |  |
| `cleared` | boolean \| "true" \| "false" \| "1" \| "0" | no |  |
| `deleted` | boolean \| "true" \| "false" \| "1" \| "0" | no |  |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
