# workspaces

Commands of the `workspaces` group. Run each with `pilot-status run <name> --json '<args>'`.

## `workspaces_list`

read-only

List the workspaces the account key's user is an ACTIVE member of, via GET /v1/workspaces. Returns { data: [{ id, name, role (OWNER \| ADMIN \| AGENT \| ANALYST), plan, createdAt, sharedCard: { linked: boolean, sourceWorkspaceId: string \| null } }] }, oldest membership first; archived workspaces are left out. `sharedCard.linked` says whether the workspace's renewals can fall back to the reseller's reserve card (`sourceWorkspaceId` is the workspace that holds that card). Use an `id` from here as the workspaceId of the other workspaces_* tools. ACCOUNT KEY ONLY: works only when this connection authenticates with a ps_account_ key (x-api-key). An OAuth/connector token, a workspace key or a number key gets 403 ACCOUNT_KEY_REQUIRED — tell the user to create an account key in Profile → API instead of retrying. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspaces_create`

write · **needs --yes after the user confirms**

Create a workspace owned by the account key's user via POST /v1/workspaces, and mint its first (PRIMARY) workspace key. Returns { id, name, plan (FREE, or PAY_AS_YOU_GO for a reseller account), createdAt, role: 'OWNER', apiKey: { id, name, key, prefix, last4, isPrimary: true, createdAt } \| null, sharedCard: { linked: boolean, sourceWorkspaceId: string \| null } }. `shareCard: true` links the new workspace to the user's reserve card source, so its renewals fall back to the reseller's card; omitted or false, the workspace is NOT shared (link it later with workspaces_shared_card_link). `apiKey` is null only when the workspace was created but minting failed — then mint one with workspaces_api_keys_create; do NOT call this again, that would create a second workspace. Not idempotent: each call creates another workspace, so confirm with the user first. 400 NAME_REQUIRED / NAME_TOO_LONG (maxLength); 409 WORKSPACE_LIMIT_REACHED (`limit`) when the user already owns as many workspaces as allowed; 400 INVALID_SHARE_CARD when shareCard is not a boolean. With shareCard: true, also 409 SHARED_CARD_NOT_CONFIGURED when no reserve card source is configured for the user (platform staff set it; tell the user to ask support); 409 SOURCE_ARCHIVED when the configured source workspace is archived; 409 NO_SHARED_OWNER when the user is no longer an ACTIVE OWNER of the source workspace. On every 409 NO workspace is created, so fixing the cause and calling again is safe. ⚠️ The raw `key` is returned ONLY in this response: show it to the user ONCE, telling them to store it now — it is a live credential for the whole workspace. Never repeat it later in the conversation nor write it into a log. ACCOUNT KEY ONLY: works only when this connection authenticates with a ps_account_ key (x-api-key). An OAuth/connector token, a workspace key or a number key gets 403 ACCOUNT_KEY_REQUIRED — tell the user to create an account key in Profile → API instead of retrying. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `name` | string | yes | Workspace name, 1–60 characters |
| `shareCard` | boolean \| "true" \| "false" \| "1" \| "0" | no | Link the new workspace to the user's reserve card source (default false: not shared) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspaces_api_keys_list`

read-only

List one workspace's tenant-scoped keys, MASKED, via GET /v1/workspaces/{workspaceId}/api-keys. Returns { data: [{ id, name, prefix, last4, isPrimary, createdAt, lastUsedAt }] } — never the key itself. Needs the user's live role ADMIN or OWNER there (apikeys:read); otherwise 403 WORKSPACE_MEMBERSHIP_REQUIRED (not a member, unknown or archived workspace) or PERMISSION_DENIED. ACCOUNT KEY ONLY: works only when this connection authenticates with a ps_account_ key (x-api-key). An OAuth/connector token, a workspace key or a number key gets 403 ACCOUNT_KEY_REQUIRED — tell the user to create an account key in Profile → API instead of retrying. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `workspaceId` | string | yes | Workspace id (from workspaces_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspaces_api_keys_create`

write · **needs --yes after the user confirms**

Mint a NAMED workspace key (ps_workspace_…, never the primary) via POST /v1/workspaces/{workspaceId}/api-keys. Returns { apiKey: { id, name, key, prefix, last4, createdAt } }. Needs the user's live role ADMIN or OWNER there (apikeys:rotate). Removing the user from the workspace revokes the keys they minted. 400 NAME_REQUIRED / NAME_TOO_LONG; 409 WORKSPACE_KEY_LIMIT_REACHED (`limit`); 403 WORKSPACE_MEMBERSHIP_REQUIRED. ⚠️ The raw `key` is returned ONLY in this response: show it to the user ONCE, telling them to store it now — it is a live credential for the whole workspace. Never repeat it later in the conversation nor write it into a log. ACCOUNT KEY ONLY: works only when this connection authenticates with a ps_account_ key (x-api-key). An OAuth/connector token, a workspace key or a number key gets 403 ACCOUNT_KEY_REQUIRED — tell the user to create an account key in Profile → API instead of retrying. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `workspaceId` | string | yes | Workspace id (from workspaces_list) |
| `name` | string | yes | Key name, 1–60 characters |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspaces_api_keys_revoke`

write · **needs --yes after the user confirms**

Revoke one NAMED workspace key via DELETE /v1/workspaces/{workspaceId}/api-keys/{keyId}. Effective on the key's next request: every integration using it stops working. Confirm with the user before calling. Returns { id, revokedAt }. 409 PRIMARY_KEY_NOT_REVOCABLE for the primary key (the in-app AI agent authenticates with it; it can only be rotated, with POST /v1/api-keys/regenerate); 404 API_KEY_NOT_FOUND for an id that is not a live workspace key of this workspace (number keys are managed on /v1/api-keys). Needs ADMIN or OWNER there (apikeys:rotate). ACCOUNT KEY ONLY: works only when this connection authenticates with a ps_account_ key (x-api-key). An OAuth/connector token, a workspace key or a number key gets 403 ACCOUNT_KEY_REQUIRED — tell the user to create an account key in Profile → API instead of retrying. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `workspaceId` | string | yes | Workspace id (from workspaces_list) |
| `keyId` | string | yes | Key id (from workspaces_api_keys_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspaces_shared_card_link`

write · **needs --yes after the user confirms**

Link a workspace to the user's reserve card source via PUT /v1/workspaces/{workspaceId}/shared-card, so its renewals fall back to the reseller's card when the workspace has no card of its own. On change it records the billing event SHARED_CARD_LINKED on the workspace. Returns { sharedCard: { linked: boolean, sourceWorkspaceId: string \| null }, changed: boolean }. Idempotent: when nothing changes, `changed` is false and no billing event is recorded. Needs the user's live role OWNER in {workspaceId}; otherwise 403 WORKSPACE_MEMBERSHIP_REQUIRED (not a member, unknown or archived workspace) or a role denial. 400 SELF_SOURCE when {workspaceId} IS the source workspace; 409 SHARED_CARD_NOT_CONFIGURED when no reserve card source is configured for the user (platform staff set it; tell the user to ask support); 409 SOURCE_ARCHIVED when the configured source workspace is archived; 409 NO_SHARED_OWNER when the user is no longer an ACTIVE OWNER of the source workspace. Confirm with the user before calling: the reseller's card will pay this workspace's renewals. ACCOUNT KEY ONLY: works only when this connection authenticates with a ps_account_ key (x-api-key). An OAuth/connector token, a workspace key or a number key gets 403 ACCOUNT_KEY_REQUIRED — tell the user to create an account key in Profile → API instead of retrying. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `workspaceId` | string | yes | Workspace id (from workspaces_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `workspaces_shared_card_unlink`

write · **needs --yes after the user confirms**

Unlink a workspace from the reserve card via DELETE /v1/workspaces/{workspaceId}/shared-card, so the reseller's card stops paying its renewals (e.g. a customer who stopped paying the reseller). From then on only the workspace's own card is charged. On change it records the billing event SHARED_CARD_UNLINKED on the workspace. Returns { sharedCard: { linked: boolean, sourceWorkspaceId: string \| null }, changed: boolean }. Idempotent: when nothing changes, `changed` is false and no billing event is recorded. Needs the user's live role OWNER in {workspaceId}; otherwise 403 WORKSPACE_MEMBERSHIP_REQUIRED (not a member, unknown or archived workspace) or a role denial. 409 NO_SHARED_OWNER when the workspace is linked to a source the user is not an ACTIVE OWNER of. Confirm with the user before calling. ACCOUNT KEY ONLY: works only when this connection authenticates with a ps_account_ key (x-api-key). An OAuth/connector token, a workspace key or a number key gets 403 ACCOUNT_KEY_REQUIRED — tell the user to create an account key in Profile → API instead of retrying. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `workspaceId` | string | yes | Workspace id (from workspaces_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
