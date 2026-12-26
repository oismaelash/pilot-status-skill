# stories

Commands of the `stories` group. Run each with `pilot-status run <name> --json '<args>'`.

## `stories_send`

write · **needs --yes after the user confirms**

Post a WhatsApp status (story) via POST /v1/stories: text (with background color, text color and font), image or video. Only works on CONNECTED QR Code numbers (not every QR Code connection supports it) — not on Meta (official, Cloud API) numbers (400 NOT_SUPPORTED_FOR_META) nor other providers (400 NOT_SUPPORTED_FOR_PROVIDER); a disconnected number is 409 WHATSAPP_INSTANCE_NOT_CONNECTED. Charges 1 message, whatever the number of recipients. Without `recipients` it goes to the phone's status privacy audience (the contacts the phone's status privacy setting allows); with `recipients` only those numbers see it. Pass `deliverAt` to schedule it for later (charged only when it goes out; cancel with story_delete before then). Returns 202 {id, status, type, recipients, deliverAt} (recipients = "explicit" or "privacy"; deliverAt = ISO time or null when immediate); follow with story_get. The outcome also reaches your webhook as `message.sent` / `message.failed` with `type: "story"`. A role without permission gets 403 PERMISSION_DENIED. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `type` | "text" \| "image" \| "video" | yes | Story kind |
| `text` | string | no | Story text (1–700 chars) — required when type is `text`, only for `text` |
| `backgroundColor` | string | no | Background color #RRGGBB/#AARRGGBB, only for `text` (default #128C7E) |
| `textColor` | string | no | Text color #RRGGBB/#AARRGGBB, only for `text` (default #FFFFFF, or black/white by the background's luminance when only backgroundColor is given) |
| `font` | "system" \| "system_text" \| "script" \| "system_bold" \| "morningbreeze" \| "calistoga" \| "exo2" \| "courier" | no | Font NAME, only for `text` (default `system`); numbers are rejected |
| `mediaUrl` | string | no | Public https URL of the image/video — required for `image`/`video` (the only way to pass media); up to 100 MiB |
| `caption` | string | no | Caption for image/video (max 1024 chars); not for `text` |
| `recipients` | string[] | no | Who sees the story: 1–5000 phone numbers in E.164 digits WITHOUT `+` (e.g. 5511999999999); more than 5000 is 400. Omit to use the phone's status privacy audience. |
| `deliverAt` | string | no | Schedule the story (ISO-8601, e.g. 2026-11-12T13:00:00-03:00): the offset is normalized to UTC (Z), a time without zone is read as UTC; an invalid value is 400 VALIDATION_ERROR; a past/now time sends immediately; no maximum ahead. The mediaUrl is downloaded at SEND time, so it must still be reachable then (otherwise the story fails with message.failed). No deliverUntil for stories. |
| `idempotencyKey` | string | no | Optional, sent as the Idempotency-Key header: any unique string up to 255 chars. Retrying with the SAME key and body returns the first accepted response without posting again. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `story_get`

read-only

Get one story via GET /v1/stories/{id}: type, status (QUEUED/SENT/FAILED/CANCELED…), caption, recipientsMode (explicit/privacy), recipientCount, the effective recipients list (null while QUEUED or when redacted by PII retention), createdAt, deliverAt (scheduled time, null when sent immediately), sentAt, revokedAt, errorMessage (public reason of a FAILED story) and errorCode (e.g. MEDIA_DOWNLOAD_FAILED) — both null when not failed. CANCELED = a scheduled story canceled with story_delete before it went out (not charged). An id that is not a story is 404. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Story id returned by stories_send |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `story_delete`

write · **needs --yes after the user confirms**

Cancel or revoke a story via DELETE /v1/stories/{id}. A SCHEDULED story (QUEUED with a future deliverAt) is canceled: 200 {id, canceledAt}, status becomes CANCELED and it is never charged. A QUEUED story already due is 409 STORY_NOT_REVOCABLE (retry once it is SENT). A story already sent (SENT, DELIVERED, READ or PLAYED) and not yet revoked is revoked (removed from the recipients' phones) within 24 h of sentAt: 200 {id, revokedAt}; after 24 h it is 410 STORY_EXPIRED (WhatsApp already removed it); other states are 409 STORY_NOT_REVOCABLE. Not charged. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Story id returned by stories_send |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
