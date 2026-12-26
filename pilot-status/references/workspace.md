# workspace

Commands of the `workspace` group. Run each with `pilot-status run <name> --json '<args>'`.

## `workspace_get`

read-only

Get the workspace (account/tenant) the current credential belongs to, via GET /v1/workspace: `{ id, name, plan, seatsUsed, seatLimit }`. Every plan allows UNLIMITED members, so `seatLimit` is always `null`; `seatsUsed` is informational only — the count of ACTIVE members plus PENDING invites still inside their 7-day window — and never blocks an invite. Read-only, and works with either a tenant-scoped API key or an OAuth/MCP token. This does NOT list members (use workspace_members_list). Rename with workspace_update; timezone/language live in workspace_settings_get / workspace_settings_update. Archiving is workspace_archive and handing the workspace to another member is workspace_transfer_ownership — both OWNER-only, OAuth/MCP token only, and confirmation-gated (preview first). Creating a NEW workspace is workspaces_create, which needs an account key (ps_account_).

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_whoami`

read-only

Who am I: describes the CURRENT credential via GET /v1/whoami — `{ workspace: { id, name }, credential ("oauth" \| "api_key" \| "account_key"), grant ("tenant" \| "numbers"), role, numbers: [{ id, name, number, state }], plan? }`. `grant: "tenant"` means the credential reaches every number of the workspace; "numbers" means only the listed ones. `role` is the live workspace role of the user behind an OAuth token or account key, and null for a plain API key. `numbers` are the numbers this credential can act on, with the full E.164. `state` is OPEN \| PARTIAL \| DISCONNECTED \| SHADOWBAN: report a number as connected ONLY when it is OPEN. An OPEN number may still not send (unpaid extra-number charge): numbers_list shows extraChargeUnpaidSince. Answer plan, limit and cost questions from `plan`: `{ name, numbers: { used, included, available }, nextNumber, messages: { used, limit } \| null (null = no limit), sendingBlocked }`. `nextNumber` is what one more number costs now, an estimate: `{ allowed, reason?, dueOnConnect?, monthly?, currency? }`, `dueOnConnect` being charged when it first connects (0 = free); null = unknown. Refused with amounts = needs a card or credits; refused without = needs another plan. `sendingBlocked` is null, or why the whole workspace cannot send: BILLING_SUSPENDED \| NO_ACTIVE_SUBSCRIPTION \| MESSAGE_LIMIT_REACHED. A missing `plan` means this credential may not see billing (say so, never guess a price); `plan: null` means it could not be read now, try again. Works with every credential kind; call it first when unsure which workspace or numbers you are operating on. Never returns secrets or key ids.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_update`

write · **needs --yes after the user confirms**

Rename the workspace via PATCH /v1/workspace. `name` is trimmed and must be 1–60 characters (400 `INVALID_NAME` otherwise); it is a label, not a key — no uniqueness, no slug, and it never changes the workspace id. Returns `{ id, name }`. The name is what people see in the workspace switcher and what archiving asks to be typed back, so confirm the exact spelling with the user. Works with a tenant-scoped ps_ API key or an OAuth/MCP token whose user is ADMIN or OWNER (403 `PERMISSION_DENIED` for AGENT/ANALYST; 403 `NUMBER_SCOPE_NOT_ALLOWED` for a key bound to a single number — these are account-wide settings). An unknown body field is refused with 400 `UNKNOWN_FIELDS` naming it, never silently dropped.

| argument | type | required | description |
|---|---|---|---|
| `name` | string | yes | New workspace name, 1–60 characters (trimmed) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_settings_get`

read-only

Read the workspace's General settings via GET /v1/workspace/settings: `{ settings: { mainCurrency, mainTimezone, mainLanguage, billingMode, currencyLocked }, phoneLinePrice: { currency, price } }`. `mainTimezone` is the IANA zone the dashboard renders times in; `mainLanguage` is pt\|en\|es; `currencyLocked: true` means the wallet already moved money and the currency can no longer change. `phoneLinePrice` is this workspace's price for a NEW phone line, in its currency. Read-only; works with a tenant-scoped API key or any member's OAuth/MCP token (ANALYST included). To change timezone/language use workspace_settings_update.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_settings_update`

write · **needs --yes after the user confirms**

Change the workspace's timezone and/or language via PATCH /v1/workspace/settings — a PARTIAL update: send only what changes (at least one field, else 400 `NO_FIELDS`). `mainTimezone` must be an IANA zone such as America/Sao_Paulo (400 `INVALID_TIMEZONE`); `mainLanguage` is pt\|en\|es (400 `INVALID_LANGUAGE`). Returns `{ settings }` as workspace_settings_get shows it. The CURRENCY is NOT changeable here (400 `CURRENCY_NOT_HERE`: it is an OWNER billing decision, made in the dashboard, and it locks after the first wallet movement), and neither is `billingMode` (400 `BILLING_MODE_NOT_HERE`: the platform sets it). Works with a tenant-scoped ps_ API key or an OAuth/MCP token whose user is ADMIN or OWNER (403 `PERMISSION_DENIED` for AGENT/ANALYST; 403 `NUMBER_SCOPE_NOT_ALLOWED` for a key bound to a single number — these are account-wide settings). An unknown body field is refused with 400 `UNKNOWN_FIELDS` naming it, never silently dropped.

| argument | type | required | description |
|---|---|---|---|
| `mainTimezone` | string | no | IANA timezone, e.g. America/Sao_Paulo, Europe/Lisbon |
| `mainLanguage` | "pt" \| "en" \| "es" | no | Workspace language |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_members_list`

read-only

List the workspace's members via GET /v1/workspace/members — ACTIVE members and PENDING invites come back in the SAME list, because they are one table. Returns `{ members, seatsUsed, seatLimit }` — `seatLimit` is always `null` (unlimited members on every plan) and `seatsUsed` is the informational count of ACTIVE members plus in-date PENDING invites — each member being `{ id, email, name, role, status: PENDING\|ACTIVE, allowedNumberIds, canBuyAndCancelLines (the OWNER let this ADMIN buy and cancel phone lines in the dashboard; read-only here), invitedAt, joinedAt, inviteExpiresAt, inviteExpired }`. `id` is the MEMBERSHIP id — it is the id that workspace_members_update / workspace_members_resend / workspace_members_remove take, not the user id. An EMPTY `allowedNumberIds` means ALL numbers, not none. `inviteExpired: true` marks a lapsed invite: the row still exists but the link no longer works and it no longer counts in `seatsUsed`. IMPORTANT: this NEVER returns the invite token or the invite URL — only a hash of the token is stored, so no read can reproduce a link; a lost link is re-issued with workspace_members_resend. Reading works with a tenant-scoped API key or an OAuth/MCP token. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_members_invite`

write · **needs --yes after the user confirms**

Invite someone to the workspace via POST /v1/workspace/members. REQUIRES an OAuth/MCP token: a classic ps_ API key is refused with 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_MEMBERS`, because there is no user behind an API key and a key must never be a path to adding an ADMIN. This NEVER assigns OWNER — `role` is ADMIN\|AGENT\|ANALYST only, and an ADMIN caller can assign just AGENT\|ANALYST (403 `ROLE_NOT_ASSIGNABLE`, whose body lists the `assignableRoles` you may use); making someone the owner is an ownership transfer and has no API. Returns `{ member, resent, emailSent }`; the invite expires in 7 days. There is no member limit on any plan, so an invite is never refused for lack of room. IMPORTANT about the link: `inviteUrl` comes back ONLY when you pass `sendEmail: false`. With the default (`sendEmail: true`) we e-mail the invitee and the response carries NO link, on purpose — a live invite must not land in every integration's request log. Use `sendEmail: false` when you will deliver the link through your own channel; that link is shown exactly once and is NOT re-derivable (only its hash is stored), so if you lose it the only way to get a working one is workspace_members_resend. Inviting an address that already has a pending invite rotates its token instead of creating a second row (`resent: true`). Errors: 409 `ALREADY_MEMBER`, 409 `ALREADY_INVITED` when that person's account already has a pending invite under another e-mail (resend that one), 400 `INVALID_EMAIL`, 429 when the invite rate limit trips (per workspace, per invitee and per IP), and 403 `FEATURE_DISABLED` while invites are not enabled for the account yet — that one is a rollout switch, not a permission problem, so do not retry: tell the user to contact support. Two more 403s apply to every member write: `WORKSPACE_MEMBERSHIP_REQUIRED` (the user behind this token is no longer an active member of the workspace — the membership is re-read on every request, so a removed or demoted user loses access at once) and `PERMISSION_DENIED` (their workspace role does not allow this action). Neither is retryable: report it instead of trying again. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `email` | string | yes | E-mail address to invite |
| `role` | "ADMIN" \| "AGENT" \| "ANALYST" | no | Role to grant (default AGENT). OWNER is not assignable |
| `allowedNumberIds` | string[] | no | WhatsApp number ids this member may act on. EMPTY or omitted = ALL numbers of the workspace (not none). An ADMIN limited here administers only these numbers |
| `sendEmail` | boolean \| "true" \| "false" \| "1" \| "0" | no | Default true. false = do NOT send the invite e-mail; the response's inviteUrl is then the only copy of the link, so deliver it yourself |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_members_resend`

write · **needs --yes after the user confirms**

Re-issue a PENDING invite and get a FRESH invite URL, via POST /v1/workspace/members/{id}/resend. REQUIRES an OAuth/MCP token (a classic ps_ API key gets 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_MEMBERS`). This ROTATES the token: the link sent before stops working immediately and the 7-day clock restarts — so it is also how you kill a leaked invite link. It is the ONLY way to recover a link lost after an invite with `sendEmail: false`, since only the token's hash is stored. Returns `{ member, emailSent }`, plus `inviteUrl` ONLY when you pass `sendEmail: false` — same rule as the invite: when we send the e-mail, the response carries no link. It does NOT change the invitee's role, e-mail or number access (use workspace_members_update, or invite the correct address). Errors: 409 `ALREADY_MEMBER` when the person already accepted (there is nothing pending to resend), 404 `NOT_FOUND` for an unknown membership id, 429 when resends are rate-limited (only the e-mail path is limited: 3 per invite per hour), and 403 `FEATURE_DISABLED` while invites are not enabled for the account yet (a rollout switch, not a permission problem — do not retry). Two more 403s apply to every member write: `WORKSPACE_MEMBERSHIP_REQUIRED` (the user behind this token is no longer an active member of the workspace — the membership is re-read on every request, so a removed or demoted user loses access at once) and `PERMISSION_DENIED` (their workspace role does not allow this action). Neither is retryable: report it instead of trying again. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Membership id of the pending invite (from workspace_members_list) |
| `sendEmail` | boolean \| "true" \| "false" \| "1" \| "0" | no | Default true. false = return the new inviteUrl without sending an e-mail |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_members_update`

write · **needs --yes after the user confirms**

Change a member's role and/or which numbers they may use, via PATCH /v1/workspace/members/{id}. REQUIRES an OAuth/MCP token (a classic ps_ API key gets 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_MEMBERS`) whose user is the workspace OWNER — changing who commands is an owner-only action. `role` is REQUIRED and is ADMIN\|AGENT\|ANALYST (400 `ROLE_NOT_ASSIGNABLE` otherwise, listing the `assignableRoles` you may use): the OWNER's own row cannot be edited (409 `OWNER_IMMUTABLE`) and nobody can be promoted to OWNER here (409 `OWNER_INVITE_FORBIDDEN`) — that is an ownership transfer: workspace_transfer_ownership (OWNER's OAuth/MCP token, confirmation-gated). 404 `NOT_FOUND` when the membership id is not in this workspace. IMPORTANT: `allowedNumberIds` REPLACES the whole list, and an EMPTY list means ALL numbers — NOT none. Omitting it keeps the member's current numbers, also when the new role is ADMIN. Limiting an ADMIN who created workspace API keys STOPS with 409 `MEMBER_HAS_API_KEYS` and the list: repeat with `apiKeyAction`. Works on PENDING invites too (the new role applies when they accept). A role change never touches billing. Two more 403s apply to every member write: `WORKSPACE_MEMBERSHIP_REQUIRED` (the user behind this token is no longer an active member of the workspace — the membership is re-read on every request, so a removed or demoted user loses access at once) and `PERMISSION_DENIED` (their workspace role does not allow this action). Neither is retryable: report it instead of trying again. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Membership id (from workspace_members_list) |
| `role` | "ADMIN" \| "AGENT" \| "ANALYST" | yes | New role (required). ADMIN\|AGENT\|ANALYST — OWNER is not assignable |
| `allowedNumberIds` | string[] | no | WhatsApp number ids this member may act on. EMPTY or omitted = ALL numbers of the workspace (not none). An ADMIN limited here administers only these numbers |
| `apiKeyAction` | "revoke" \| "keep" | no | Only when limiting an ADMIN answers 409 `MEMBER_HAS_API_KEYS`: what to do with the workspace API keys they created, which reach EVERY number. Ask the user; never choose for them |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_members_set_numbers`

write · **needs --yes after the user confirms**

Set WHICH WhatsApp numbers of the workspace a member may see and act on, via PATCH /v1/workspace/members/{id}/numbers — without touching their role. REQUIRES an OAuth/MCP token (a classic ps_ API key gets 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_MEMBERS`) whose user is ADMIN or OWNER. `allowedNumberIds` is REQUIRED and REPLACES the whole list; `[]` means ALL numbers, including numbers connected later — NOT none. To restrict, pass the exact ids to keep (call workspace_members_list for the current list and numbers_list for the ids). A member restricted to some numbers does NOT gain numbers connected later until someone adds them here. 409 `SCOPE_NOT_APPLICABLE` when the member is the OWNER (who always sees every number); 403 `OWNER_REQUIRED` when an ADMIN tries to limit an ADMIN (only the OWNER can); 409 `MEMBER_HAS_API_KEYS` with the list when limiting an ADMIN who created workspace API keys (repeat with `apiKeyAction`); 404 `NOT_FOUND` when the membership id is not in this workspace; 400 `INVALID_SCOPE` / `UNKNOWN_FIELDS` for a bad body. Prefer this over workspace_members_update when only the numbers change: that one is OWNER-only and also needs the role. Works on PENDING invites too. Two more 403s apply to every member write: `WORKSPACE_MEMBERSHIP_REQUIRED` (the user behind this token is no longer an active member of the workspace — the membership is re-read on every request, so a removed or demoted user loses access at once) and `PERMISSION_DENIED` (their workspace role does not allow this action). Neither is retryable: report it instead of trying again. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Membership id (from workspace_members_list) |
| `allowedNumberIds` | string[] | yes | REQUIRED. WhatsApp number ids this member may act on. [] = ALL numbers of the workspace (not none) |
| `apiKeyAction` | "revoke" \| "keep" | no | Only when limiting an ADMIN answers 409 `MEMBER_HAS_API_KEYS`: what to do with the workspace API keys they created, which reach EVERY number. Ask the user; never choose for them |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_members_remove`

write · **needs --yes after the user confirms**

Remove an ACTIVE member OR revoke a PENDING invite via DELETE /v1/workspace/members/{id} — one call for both, because they are the same row; there is no separate revoke endpoint. OWNER-only: REQUIRES an OAuth/MCP token (a classic ps_ API key gets 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_MEMBERS`) whose user is the workspace OWNER. The preview reads GET /v1/workspace/members and shows the member's e-mail, name, role, status and number access, and what they lose; an unknown id is refused there (404 `NOT_FOUND`) and the OWNER's own row too (409 `OWNER_IMMUTABLE` — transfer ownership first with workspace_transfer_ownership). IMPORTANT: if the member created API keys that still work, the execution STOPS with 409 `MEMBER_HAS_API_KEYS` and lists them in `apiKeys` — nothing is removed and that token is spent; show the list to the user, then start again (new preview) with `apiKeyAction: "revoke"` (kill those keys) or `"keep"` (transfer them to you). The choice is never made for you on purpose: revoking by omission takes down production integrations in the middle of an offboarding. Removal also revokes the person's OAuth refresh tokens; the response reports `{ email, apiKeysRevoked, apiKeysReassigned, oauthTokensRevoked }`. Irreversible — re-adding them needs a fresh invite. Two more 403s apply to every member write: `WORKSPACE_MEMBERSHIP_REQUIRED` (the user behind this token is no longer an active member of the workspace — the membership is re-read on every request, so a removed or demoted user loses access at once) and `PERMISSION_DENIED` (their workspace role does not allow this action). Neither is retryable: report it instead of trying again. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Membership id (from workspace_members_list) |
| `apiKeyAction` | "revoke" \| "keep" | no | Only needed after a 409 MEMBER_HAS_API_KEYS: revoke = invalidate the keys the member created; keep = re-assign them to you and leave them working |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_archive`

write · **needs --yes after the user confirms**

ARCHIVE the workspace the credential belongs to, via POST /v1/workspace/archive. This locks EVERYONE out, the caller included: the token that made the call stops resolving a membership on the next request, and every ps_ key of the workspace stops authenticating. There is NO unarchive route — undoing it takes support. `confirmName` must be the workspace name typed EXACTLY as it is (case-sensitive; surrounding spaces are trimmed); ask the user to type it. The preview reads GET /v1/workspace and GET /v1/workspace/members and shows the workspace, who loses access and whether `confirmName` matches — a mismatch is refused there (400 `CONFIRMATION_MISMATCH`) without issuing a token. Execution errors: 409 `ALREADY_ARCHIVED`, 409 `WORKSPACE_HAS_NUMBERS` (some WhatsApp number is not deleted yet — archiving does not stop their billing, so delete them first; `numbers` is the count), 400 `CONFIRMATION_MISMATCH`. Returns `{ archivedAt }`. OWNER-only: REQUIRES the OWNER's own OAuth/MCP token (or their account key) — a ps_ workspace or number API key is refused with 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_WORKSPACE`, any other role with 403 `PERMISSION_DENIED`. Neither is retryable: report it. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `confirmName` | string | yes | The workspace name, typed exactly as it is (workspace_get returns it) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspace_transfer_ownership`

write · **needs --yes after the user confirms**

Make another ACTIVE member the workspace OWNER, via POST /v1/workspace/transfer-ownership. The owner is who PAYS and the only one who can archive, purge numbers or transfer again. Side effects: you (the current owner) become ADMIN, and BOTH sides get their OAuth refresh tokens revoked — this MCP connection must re-consent once its access token expires. Only the NEW owner can transfer it back. `email` is the new owner's e-mail as workspace_members_list shows it (case-insensitive). The preview reads GET /v1/workspace/members and shows the target member and the current owner; a target that is not a member (400 `NOT_A_MEMBER`), has not accepted the invite yet (400 `TARGET_NOT_ACTIVE`) or already owns it (409 `ALREADY_OWNER`) is refused there without issuing a token. Execution may also return 409 `OWNERSHIP_CHANGED` (re-read the members and start over) or 409 `NOT_OWNER`. Returns `{ newOwnerId }` (you are now ADMIN). OWNER-only: REQUIRES the OWNER's own OAuth/MCP token (or their account key) — a ps_ workspace or number API key is refused with 403 `MACHINE_CREDENTIAL_CANNOT_MANAGE_WORKSPACE`, any other role with 403 `PERMISSION_DENIED`. Neither is retryable: report it. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `email` | string | yes | E-mail of the ACTIVE member who becomes the owner |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
