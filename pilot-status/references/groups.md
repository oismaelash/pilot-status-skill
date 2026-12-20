# groups

Commands of the `groups` group. Run each with `pilot-status run <name> --json '<args>'`.

## `groups_list`

read-only

List WhatsApp groups for the key's connected instance via GET /v1/groups. Works for both unofficial (QR) numbers and official Meta Cloud API numbers (an approved Official Business Account). Number-scoped API key required.

No arguments.

## `groups_create`

write · **needs --yes after the user confirms**

Create a WhatsApp group via POST /v1/groups. Provide a subject and optional initial participants (E.164 digits). Works for unofficial numbers and Meta Cloud API numbers (approved Official Business Account); Meta numbers that are not OBA / do not have groups enabled return 400 META_GROUPS_NOT_ELIGIBLE. 504 GROUP_CREATE_TIMEOUT: WhatsApp did not confirm in time and the group MAY exist; call groups_list before retrying (a blind retry can create a duplicate). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `subject` | string | yes | Group subject / name |
| `participants` | string[] | no | WhatsApp participants as phone numbers in E.164 digits |

## `group_info`

read-only

Fetch a WhatsApp group's info (subject, participants and their roles) via GET /v1/groups/{groupId}. Works for unofficial and Meta Cloud API numbers. On QR numbers each participant is { participantId, phone, name, isAdmin, isSuperAdmin } (participantId = the same value as the webhook participantId; phone in E.164, null when unknown); 502 GROUP_INFO_UNAVAILABLE when the group cannot be queried — retry later. Official numbers keep { wa_id, user_id, role }. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |

## `group_leave`

write · **needs --yes after the user confirms**

Leave a WhatsApp group (close it, for a Meta group) via DELETE /v1/groups/{groupId}. The number stops receiving the group's messages and cannot rejoin without a new invite. Returns `{ id }` (the group JID). Errors: 400 FEATURE_NOT_SUPPORTED when the number's provider cannot leave groups. Requires `groups:manage`. Number-scoped API key required. Confirm with the user first.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |

## `group_participants_add`

write · **needs --yes after the user confirms**

Add participants to a WhatsApp group via POST /v1/groups/{groupId}/participants. Works for unofficial and Meta Cloud API numbers. 409 PARTICIPANT_NOT_IN_GROUP: a participant is not in the group. Returns { affected: [{ wa_id }], participants?: [{ number, status }] }. `participants` (per-number outcome) is present only on QR numbers whose engine reports it, omitted on official numbers. status: added \| invite_required (privacy blocked a direct add; WhatsApp sent an invite) \| not_found (not on WhatsApp) \| already_member \| removed \| not_member (skipped) \| promoted \| demoted \| failed (WhatsApp refused). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `participants` | string[] | yes | WhatsApp participants as phone numbers in E.164 digits |

## `group_participants_remove`

write · **needs --yes after the user confirms**

Remove participants from a WhatsApp group via DELETE /v1/groups/{groupId}/participants. Works for unofficial and Meta Cloud API numbers. 409 PARTICIPANT_NOT_IN_GROUP: a participant is not in the group. Returns { affected: [{ wa_id }], participants?: [{ number, status }] }. `participants` (per-number outcome) is present only on QR numbers whose engine reports it, omitted on official numbers. status: added \| invite_required (privacy blocked a direct add; WhatsApp sent an invite) \| not_found (not on WhatsApp) \| already_member \| removed \| not_member (skipped) \| promoted \| demoted \| failed (WhatsApp refused). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `participants` | string[] | yes | WhatsApp participants as phone numbers in E.164 digits |

## `group_participants_promote`

write

Promote participants to admin in a WhatsApp group via POST /v1/groups/{groupId}/participants/promote. Works for unofficial and Meta Cloud API numbers. 409 PARTICIPANT_NOT_IN_GROUP: a participant is not in the group. Returns { affected: [{ wa_id }], participants?: [{ number, status }] }. `participants` (per-number outcome) is present only on QR numbers whose engine reports it, omitted on official numbers. status: added \| invite_required (privacy blocked a direct add; WhatsApp sent an invite) \| not_found (not on WhatsApp) \| already_member \| removed \| not_member (skipped) \| promoted \| demoted \| failed (WhatsApp refused). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `participants` | string[] | yes | WhatsApp participants as phone numbers in E.164 digits |

## `group_participants_demote`

write · **needs --yes after the user confirms**

Demote admins to regular participants in a WhatsApp group via POST /v1/groups/{groupId}/participants/demote. Works for unofficial and Meta Cloud API numbers. 409 PARTICIPANT_NOT_IN_GROUP: a participant is not in the group. Returns { affected: [{ wa_id }], participants?: [{ number, status }] }. `participants` (per-number outcome) is present only on QR numbers whose engine reports it, omitted on official numbers. status: added \| invite_required (privacy blocked a direct add; WhatsApp sent an invite) \| not_found (not on WhatsApp) \| already_member \| removed \| not_member (skipped) \| promoted \| demoted \| failed (WhatsApp refused). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `participants` | string[] | yes | WhatsApp participants as phone numbers in E.164 digits |

## `group_invite`

write · **needs --yes after the user confirms**

Get (or reset) a WhatsApp group's invite link via POST /v1/groups/{groupId}/invite. Pass reset:true to revoke the current link and generate a new one. Works for unofficial and Meta Cloud API numbers. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `reset` | boolean | no | Revoke the current invite link and generate a fresh one |

## `group_pin`

write · **needs --yes after the user confirms**

Pin or unpin a message in a WhatsApp group via POST /v1/groups/{groupId}/pin. Provide the messageId and action ('pin' or 'unpin'). Supported on Meta Cloud API and on QR Code connections; some QR Code connections do not support pinning group messages. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `groupId` | string | yes | WhatsApp group JID ending in @g.us. For Meta Cloud API numbers this is the pseudo-JID <META_GROUP_ID>@g.us returned by GET /v1/groups and group webhooks. |
| `messageId` | string | yes | Provider message id to pin/unpin |
| `action` | "pin" \| "unpin" | yes | Whether to pin or unpin the message |

## `group_join`

write · **needs --yes after the user confirms**

Join a WhatsApp group by invite link or invite code via POST /v1/groups/join. QR Code connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Provide exactly one of inviteLink (https://chat.whatsapp.com/<code>) or code. Returns { id, name, status } where id is the group JID ending in @g.us and status is joined \| already_member \| pending_approval. Joining a group the number is already in is a no-op success (already_member). Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `inviteLink` | string | no | WhatsApp group invite link (https://chat.whatsapp.com/<code>) |
| `code` | string | no | WhatsApp group invite code (5-64 chars of A-Z, a-z, 0-9, _ or -) |

## `community_create`

write · **needs --yes after the user confirms**

Create a WhatsApp community via POST /v1/communities. Returns 201 { id, name } where id is the community JID ending in @g.us (use it as communityId and as a groupId target). QR Code connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Creating external state is not idempotent: send an Idempotency-Key on retries. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `name` | string | yes | Community name (1-100 characters) |

## `community_groups_add`

write · **needs --yes after the user confirms**

Add groups to a WhatsApp community via POST /v1/communities/{communityId}/groups. communityId and each group id are WhatsApp JIDs ending in @g.us (1-50 unique ids). Returns 200 { added, failed }; per-group refusals appear in failed and retrying is safe. QR Code connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `communityId` | string | yes | Community JID ending in @g.us |
| `groupIds` | string[] | yes | Group JIDs ending in @g.us (1-50 unique ids) |

## `community_groups_remove`

write · **needs --yes after the user confirms**

Remove groups from a WhatsApp community via DELETE /v1/communities/{communityId}/groups. communityId and each group id are WhatsApp JIDs ending in @g.us (1-50 unique ids). Returns 200 { removed, failed }; the group keeps existing and can be re-added. QR Code connections only; Meta Cloud API and other connection types answer 400 FEATURE_NOT_SUPPORTED. Number-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `communityId` | string | yes | Community JID ending in @g.us |
| `groupIds` | string[] | yes | Group JIDs ending in @g.us (1-50 unique ids) |

## `newsletters_list`

read-only

List WhatsApp newsletter channels for the key's connected instance via GET /v1/newsletters. Number-scoped API key required. Not supported for Meta numbers.

No arguments.
