# media

Commands of the `media` group. Run each with `pilot-status run <name> --json '<args>'`.

## `media_get`

read-only

Download a WhatsApp (Meta Cloud API) media object via GET /v1/media/{mediaId}. The mediaId comes from an inbound message's `media.id` (surfaced by messages_unread, messages_group, and message_get on META numbers). Returns { url, mimeType, fileName }: `url` is a hosted (S3) link to the media bytes. Requires the Meta phone number id (phoneNumberId) that received the media. Number-scoped: pass whatsappNumberId (or use a number-scoped key).

| argument | type | required | description |
|---|---|---|---|
| `mediaId` | string | yes | Meta media id (from an inbound message's media payload) |
| `phoneNumberId` | string | yes | Meta phone number id (metaPhoneId) of the number that received the media |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `media_upload`

write · **needs --yes after the user confirms**

Upload a file the user actually attached via POST /v1/media, then send it with messages_send passing `media: { id: "up_…" }` (mediaType defaults to the upload's type; works for audio too). Returns { mediaId, type, mimeType, size, expiresAt }; the upload expires in 24 h and only the same number can send it. Accepts at most 5 MB here: above that, host the file and pass its public http(s) URL as `media` to messages_send. Allowed types depend on the number (official number: image jpeg/png 5 MB, video mp4/3gpp 16 MB, audio 16 MB, document 100 MB; QR number: image 10 MB, video 64 MB, audio 16 MB, document 100 MB); text/html and image/svg+xml are never accepted. Errors: 413 MEDIA_TOO_LARGE, 415 MEDIA_TYPE_NOT_ALLOWED, 422 MEDIA_TYPE_MISMATCH (bytes do not match mimeType). Never generate or fabricate file bytes. Number-scoped: pass whatsappNumberId (or use a number-scoped key).

| argument | type | required | description |
|---|---|---|---|
| `data` | string | yes | File bytes as base64, optionally a data URI (data:application/pdf;base64,...). At most 5 MB decoded |
| `filename` | string | yes | File name, e.g. "boleto.pdf" |
| `mimeType` | string | yes | MIME type of the file, e.g. "application/pdf" |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
