# conversations

Commands of the `conversations` group. Run each with `pilot-status run <name> --json '<args>'`.

## `conversations_list`

read-only

List conversations for the key's WhatsApp number via GET /v1/conversations, ordered by last message. Read one with messages_history: pass its `id` as `conversationId`, or a group's `groupId` (null when it is not a group). Supports startDate/endDate (ISO-8601, filter by last-message time) and page/pageSize. Returns empty when the number's privacy mode is RELAY_ONLY; respects the STORE_X_DAYS retention window. Number-scoped API key required. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `startDate` | string | no | inclusive lower bound (ISO-8601) |
| `endDate` | string | no | inclusive upper bound (ISO-8601) |
| `page` | integer | no | 1-based page number |
| `pageSize` | integer | no | items per page (max 200) |
