# media

Commands of the `media` group. Run each with `pilot-status run <name> --json '<args>'`.

## `media_get`

read-only

Download a WhatsApp (Meta Cloud API) media object via GET /v1/media/{mediaId}. The mediaId comes from an inbound message's `media.id` (surfaced by messages_unread, messages_group, and message_get on META numbers). Returns { url, mimeType, fileName }: `url` is a hosted (S3) link to the media bytes. Requires the Meta phone number id (phoneNumberId) that received the media. Number-scoped: pass whatsappNumberId (or use a number-scoped key).

| argument | type | required | description |
|---|---|---|---|
| `mediaId` | string | yes | Meta media id (from an inbound message's media payload) |
| `phoneNumberId` | string | yes | Meta phone number id (metaPhoneId) of the number that received the media |
