# api-keys

Commands of the `api-keys` group. Run each with `pilot-status run <name> --json '<args>'`.

## `api_keys_list`

read-only

List the tenant's per-number API keys via GET /v1/api-keys (TENANT-only). One entry per number: `{ numberId, number, displayName, keyId, keyLast4, key, revealable }`, where `key` is the real usable value and `revealable` says whether it could be recovered. The result DOES contain usable `key` values — treat it as a secret and never echo it into a chat transcript or a log; show a key to the user only when they asked for it. Keys revealed here stay valid after this connection is revoked: only regenerating a number's key (api_keys_regenerate_number) invalidates it. If the user needs a key value and this call 403s, do NOT send them to the dashboard's API Keys screen: it shows a number's existing key only masked (prefix + last 4 characters; a key appears in clear there only once, right after it is regenerated). The only dashboard view that shows a number's ps_ key in clear is the native setup kit of the Chatwoot integration screen, and only to the workspace OWNER (`apikeys:reveal`). Tell them to ask the workspace owner, or to rotate the number's key with api_keys_regenerate_number — which INVALIDATES the current one, so confirm before suggesting it. OWNER-ONLY OVER OAUTH: with an OAuth/MCP connection, revealing or creating an API key works only while the connected user is the workspace OWNER, checked live on every call (a demotion after connecting takes effect at once); any other role gets 403 OAUTH_SECRET_REQUIRES_OWNER — tell the user only the workspace owner can do it. Every such reveal/creation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). A classic ps_ API key is not affected by this rule.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `api_keys_regenerate_number`

write · **needs --yes after the user confirms**

Regenerate (rotate) the default API key of ONE WhatsApp number via POST /v1/api-keys (TENANT-scoped). It revokes ONLY the number's DEFAULT key — named number keys (number_api_key_create) keep working. The previous default key is immediately revoked and the new raw key is returned exactly once (store it now). This does NOT regenerate the tenant's own key. Pass the target number as `whatsappNumberId`. Confirm with the user before calling: every integration using the old key stops at once. The new key outlives this connection's revocation — revoking the connector does not revoke it. The previous default key stops working IMMEDIATELY. For a rotation WITHOUT downtime do not regenerate: create a named number key (number_api_key_create), switch the integration to it, then revoke the old one (number_api_key_revoke) or regenerate the default. OWNER-ONLY OVER OAUTH: with an OAuth/MCP connection, revealing or creating an API key works only while the connected user is the workspace OWNER, checked live on every call (a demotion after connecting takes effect at once); any other role gets 403 OAUTH_SECRET_REQUIRES_OWNER — tell the user only the workspace owner can do it. Every such reveal/creation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). A classic ps_ API key is not affected by this rule. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | yes | WhatsApp number id whose default API key should be regenerated |

## `api_keys_regenerate`

write · **needs --yes after the user confirms**

⛔ REVOKE AND REPLACE THE CALLER'S OWN API KEY via POST /v1/api-keys/regenerate. With a workspace (tenant) key or an OAuth/MCP connection this rotates the WORKSPACE'S PRIMARY KEY; with a number key it rotates that number's key. The old key stops working IMMEDIATELY — every integration, server, n8n flow or SDK that uses it breaks until it is updated, and if this connection itself authenticates with that key, THIS CONNECTION STOPS WORKING on its next call. The new raw key is returned exactly once (`{ id, name, key, keyPrefix, keyLast4, scope, whatsappNumberId, createdAt }`) — store it now. To rotate ONE number's key without touching the workspace key use api_keys_regenerate_number. Errors: 403 NUMBERS_GRANT_NOT_ALLOWED for a per-number OAuth grant; 403 for a non-OWNER (needs `apikeys:reveal`). The previous key stops working IMMEDIATELY. For a rotation WITHOUT downtime do not regenerate: create a named workspace key (ps_workspace_, workspaces_api_keys_create) or use an account key, switch the integration to it, then revoke the old one (workspaces_api_keys_revoke). OWNER-ONLY OVER OAUTH: with an OAuth/MCP connection, revealing or creating an API key works only while the connected user is the workspace OWNER, checked live on every call (a demotion after connecting takes effect at once); any other role gets 403 OAUTH_SECRET_REQUIRES_OWNER — tell the user only the workspace owner can do it. Every such reveal/creation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). A classic ps_ API key is not affected by this rule. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `number_api_keys_list`

read-only

List the live API keys of ONE number via GET /v1/numbers/{numberId}/api-keys, default key first: `{ data: [{ id, name, prefix, last4, isPrimary, createdAt, lastUsedAt }] }`. Values are MASKED — never the key itself. 404 for an unknown number. Workspace (ps_workspace_) or account key only — a number key gets 403. Writes need `apikeys:rotate`. `numberId` accepts the number id or its primary instance id.

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `number_api_key_create`

write · **needs --yes after the user confirms**

Create a NAMED API key (ps_number_) for ONE number via POST /v1/numbers/{numberId}/api-keys — the zero-downtime way to rotate: create, switch the integration, then revoke the old key. Returns 201 `{ apiKey: { id, name, key, prefix, last4, createdAt } }`. ⚠️ The raw `key` is shown ONCE: store it now, never echo it into a chat or a log. At most 20 keys per number including the default (409 limit_reached). Errors: 400 name_required / name_too_long, 404 unknown number. Workspace (ps_workspace_) or account key only — a number key gets 403. Writes need `apikeys:rotate`. `numberId` accepts the number id or its primary instance id. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) |
| `name` | string | yes | Key label, 1-60 characters (e.g. 'n8n production') |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `number_api_key_revoke`

write · **needs --yes after the user confirms**

Revoke ONE named API key of a number via DELETE /v1/numbers/{numberId}/api-keys/{keyId}; it stops working IMMEDIATELY. Returns `{ revoked: true, id }`. The default key cannot be revoked here (409 primary_key_use_regenerate — use api_keys_regenerate_number). 404 for an unknown number or key. The preview reads number_api_keys_list to show which key goes. Workspace (ps_workspace_) or account key only — a number key gets 403. Writes need `apikeys:rotate`. `numberId` accepts the number id or its primary instance id. CONFIRMATION REQUIRED (two calls): call it first WITHOUT `confirm_token` — nothing changes, you get `preview` and a `confirm_token` valid for 5 minutes. Show the whole preview to the user and wait for an explicit YES. Only then call again with the SAME arguments plus `confirm_token`. Never confirm on your own; a token is single-use.

| argument | type | required | description |
|---|---|---|---|
| `numberId` | string | yes | WhatsApp number id (from numbers_list) |
| `keyId` | string | yes | Key id (from number_api_keys_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
