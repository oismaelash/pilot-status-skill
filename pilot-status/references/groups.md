# groups

Commands of the `groups` group. Run each with `pilot-status run <name> --json '<args>'`.

## `groups_list`

read-only

List WhatsApp groups for the key's connected instance via GET /v1/groups. Works for both unofficial (QR) numbers and official Meta Cloud API numbers (an approved Official Business Account). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `groups_create`

write · **needs --yes after the user confirms**

Create a WhatsApp group via POST /v1/groups. Provide a subject and optional initial participants (E.164 digits). Works for unofficial numbers and Meta Cloud API numbers (approved Official Business Account); Meta numbers that are not OBA / do not have groups enabled return 400 META_GROUPS_NOT_ELIGIBLE. 504 GROUP_CREATE_TIMEOUT: WhatsApp did not confirm in time and the group MAY exist; call groups_list before retrying (a blind retry can create a duplicate). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `subject` | string | yes | Group subject / name |
| `participants` | string[] | no | WhatsApp participants as phone numbers in E.164 digits |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_info`

read-only

Fetch a WhatsApp group's info (subject, participants and their roles) via GET /v1/groups/{groupId}. Works for unofficial and Meta Cloud API numbers. On QR numbers each participant is { participantId, phone, name, isAdmin, isSuperAdmin } (participantId = the same value as the webhook participantId; phone in E.164, null when unknown); 502 GROUP_INFO_UNAVAILABLE when the group cannot be queried — retry later. Official numbers keep { wa_id, user_id, role }. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_leave`

write · **needs --yes after the user confirms**

Leave a WhatsApp group (close it, for a Meta group) via DELETE /v1/groups/{groupId}. The number stops receiving the group's messages and cannot rejoin without a new invite. Returns `{ id }` (the group JID). Errors: 400 FEATURE_NOT_SUPPORTED when the number's provider cannot leave groups. Requires `groups:manage`. Number-scoped API key required. Confirm with the user first.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_participants_add`

write · **needs --yes after the user confirms**

Add participants to a WhatsApp group via POST /v1/groups/{groupId}/participants. Works for unofficial and Meta Cloud API numbers. 409 PARTICIPANT_NOT_IN_GROUP: a participant is not in the group. Returns { affected: [{ wa_id }], participants?: [{ number, status }] }. `participants` (per-number outcome) is present only on QR numbers whose engine reports it, omitted on official numbers. status: added \| invite_required (privacy blocked a direct add; WhatsApp sent an invite) \| not_found (not on WhatsApp) \| already_member \| removed \| not_member (skipped) \| promoted \| demoted \| failed (WhatsApp refused). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `participants` | string[] | yes | WhatsApp participants as phone numbers in E.164 digits |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_participants_remove`

write · **needs --yes after the user confirms**

Remove participants from a WhatsApp group via DELETE /v1/groups/{groupId}/participants. Works for unofficial and Meta Cloud API numbers. 409 PARTICIPANT_NOT_IN_GROUP: a participant is not in the group. Returns { affected: [{ wa_id }], participants?: [{ number, status }] }. `participants` (per-number outcome) is present only on QR numbers whose engine reports it, omitted on official numbers. status: added \| invite_required (privacy blocked a direct add; WhatsApp sent an invite) \| not_found (not on WhatsApp) \| already_member \| removed \| not_member (skipped) \| promoted \| demoted \| failed (WhatsApp refused). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `participants` | string[] | yes | WhatsApp participants as phone numbers in E.164 digits |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_participants_promote`

write · **needs --yes after the user confirms**

Promote participants to admin in a WhatsApp group via POST /v1/groups/{groupId}/participants/promote. Works for unofficial and Meta Cloud API numbers. 409 PARTICIPANT_NOT_IN_GROUP: a participant is not in the group. Returns { affected: [{ wa_id }], participants?: [{ number, status }] }. `participants` (per-number outcome) is present only on QR numbers whose engine reports it, omitted on official numbers. status: added \| invite_required (privacy blocked a direct add; WhatsApp sent an invite) \| not_found (not on WhatsApp) \| already_member \| removed \| not_member (skipped) \| promoted \| demoted \| failed (WhatsApp refused). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `participants` | string[] | yes | WhatsApp participants as phone numbers in E.164 digits |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_participants_demote`

write · **needs --yes after the user confirms**

Demote admins to regular participants in a WhatsApp group via POST /v1/groups/{groupId}/participants/demote. Works for unofficial and Meta Cloud API numbers. 409 PARTICIPANT_NOT_IN_GROUP: a participant is not in the group. Returns { affected: [{ wa_id }], participants?: [{ number, status }] }. `participants` (per-number outcome) is present only on QR numbers whose engine reports it, omitted on official numbers. status: added \| invite_required (privacy blocked a direct add; WhatsApp sent an invite) \| not_found (not on WhatsApp) \| already_member \| removed \| not_member (skipped) \| promoted \| demoted \| failed (WhatsApp refused). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `participants` | string[] | yes | WhatsApp participants as phone numbers in E.164 digits |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_invite`

write · **needs --yes after the user confirms**

Get (or reset) a WhatsApp group's invite link via POST /v1/groups/{groupId}/invite. Pass reset:true to revoke the current link and generate a new one. Works for unofficial and Meta Cloud API numbers. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `reset` | boolean | no | Revoke the current invite link and generate a fresh one |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_pin`

write · **needs --yes after the user confirms**

Pin or unpin a message in a WhatsApp group via POST /v1/groups/{groupId}/pin. Provide the messageId and action ('pin' or 'unpin'). Supported on Meta Cloud API and on QR Code connections; some QR Code connections do not support pinning group messages. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `messageId` | string | yes | Provider message id to pin/unpin |
| `action` | "pin" \| "unpin" | yes | Whether to pin or unpin the message |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_update_photo`

write · **needs --yes after the user confirms**

Replace a WhatsApp group's photo via PUT /v1/groups/{groupId}/photo. Unofficial (QR Code) connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Provide image as a public http(s) URL or a data URI (data:image/jpeg;base64,... or data:image/png;base64,...), max 12,000,000 characters; an unusable image answers 400 INVALID_IMAGE. Replaces the previous photo. Returns { id } (the group JID). Requires `groups:manage`. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `image` | string | yes | Public http(s) URL or data URI (data:image/jpeg;base64,... or data:image/png;base64,...) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_update_description`

write · **needs --yes after the user confirms**

Replace a WhatsApp group's description via PUT /v1/groups/{groupId}/description. Unofficial (QR Code) connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Provide description with 1-512 characters after trimming; it replaces the previous description. Returns { id } (the group JID). Requires `groups:manage`. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `description` | string | yes | New group description (1-512 characters) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_update_name`

write · **needs --yes after the user confirms**

Replace a WhatsApp group's name via PUT /v1/groups/{groupId}/name. Unofficial (QR Code) connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Provide name with 1-100 characters after trimming; it replaces the previous name. Returns { id } (the group JID). Requires `groups:manage`. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `name` | string | yes | New group name (1-100 characters) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `group_join`

write · **needs --yes after the user confirms**

Join a WhatsApp group by invite link or invite code via POST /v1/groups/join. QR Code connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Provide exactly one of inviteLink (https://chat.whatsapp.com/<code>) or code. Returns { id, name, status } where id is the group JID ending in @g.us and status is joined \| already_member \| pending_approval. Joining a group the number is already in is a no-op success (already_member). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `inviteLink` | string | no | WhatsApp group invite link (https://chat.whatsapp.com/<code>) |
| `code` | string | no | WhatsApp group invite code (5-64 chars of A-Z, a-z, 0-9, _ or -) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `community_create`

write · **needs --yes after the user confirms**

Create a WhatsApp community via POST /v1/communities. Returns 201 { id, name } where id is the community JID ending in @g.us (use it as communityId and as a groupId target). QR Code connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Creating external state is not idempotent: send an Idempotency-Key on retries (`idempotencyKey` is sent as the Idempotency-Key header; same key + same body replays the first 201 for 24h; 400 IDEMPOTENCY_KEY_INVALID, 409 IDEMPOTENCY_KEY_IN_USE / IDEMPOTENCY_KEY_REUSED, 503 IDEMPOTENCY_UNAVAILABLE). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `name` | string | yes | Community name (1-100 characters) |
| `idempotencyKey` | string | no | Optional Idempotency-Key header: retrying with the SAME key and body replays the first 201 response |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `community_groups_add`

write · **needs --yes after the user confirms**

Add groups to a WhatsApp community via POST /v1/communities/{communityId}/groups. communityId and each group id are WhatsApp JIDs ending in @g.us (1-50 unique ids). Returns 200 { added, failed }; per-group refusals appear in failed and retrying is safe. QR Code connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `communityId` | string | yes | Community JID ending in @g.us |
| `groupIds` | string[] | yes | Group JIDs ending in @g.us (1-50 unique ids) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `community_groups_remove`

write · **needs --yes after the user confirms**

Remove groups from a WhatsApp community via DELETE /v1/communities/{communityId}/groups. communityId and each group id are WhatsApp JIDs ending in @g.us (1-50 unique ids). Returns 200 { removed, failed }; the group keeps existing and can be re-added. QR Code connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `communityId` | string | yes | Community JID ending in @g.us |
| `groupIds` | string[] | yes | Group JIDs ending in @g.us (1-50 unique ids) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `newsletters_list`

read-only

List WhatsApp newsletter channels for the key's connected instance via GET /v1/newsletters. Number-scoped API key required. Not supported for Meta numbers.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
