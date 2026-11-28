# api-keys

Commands of the `api-keys` group. Run each with `pilot-status run <name> --json '<args>'`.

## `api_keys_list`

read-only

List the tenant's per-number API keys via GET /v1/api-keys (TENANT-only). One entry per number: `{ numberId, number, displayName, keyId, keyLast4, key, revealable }`, where `key` is the real usable value and `revealable` says whether it could be recovered. The result DOES contain usable `key` values — treat it as a secret and never echo it into a chat transcript or a log; show a key to the user only when they asked for it. Keys revealed here stay valid after this connection is revoked: only regenerating a number's key (api_keys_regenerate_number) invalidates it. If the user needs a key value and this call 403s, do NOT send them to the dashboard's API Keys screen: it shows a number's existing key only masked (prefix + last 4 characters; a key appears in clear there only once, right after it is regenerated). The only dashboard view that shows a number's ps_ key in clear is the native setup kit of the Chatwoot integration screen, and only to the workspace OWNER (`apikeys:reveal`). Tell them to ask the workspace owner, or to rotate the number's key with api_keys_regenerate_number — which INVALIDATES the current one, so confirm before suggesting it. OWNER-ONLY OVER OAUTH: with an OAuth/MCP connection, revealing or creating an API key works only while the connected user is the workspace OWNER, checked live on every call (a demotion after connecting takes effect at once); any other role gets 403 OAUTH_SECRET_REQUIRES_OWNER — tell the user only the workspace owner can do it. Every such reveal/creation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). A classic ps_ API key is not affected by this rule.

No arguments.

## `api_keys_regenerate_number`

write · **needs --yes after the user confirms**

Regenerate (rotate) the default API key of ONE WhatsApp number via POST /v1/api-keys (TENANT-scoped). Pilot Status keeps a single default key per number — there is no 'create another key' concept, only regenerate. The number's previous key is immediately revoked and the new raw key is returned exactly once (store it now). This does NOT regenerate the tenant's own key. Pass the target number as `whatsappNumberId`. Confirm with the user before calling: every integration using the old key stops at once. The new key outlives this connection's revocation — revoking the connector does not revoke it. OWNER-ONLY OVER OAUTH: with an OAuth/MCP connection, revealing or creating an API key works only while the connected user is the workspace OWNER, checked live on every call (a demotion after connecting takes effect at once); any other role gets 403 OAUTH_SECRET_REQUIRES_OWNER — tell the user only the workspace owner can do it. Every such reveal/creation is recorded in the workspace's audit log (who, which app, what, when, IP — never the value). A classic ps_ API key is not affected by this rule.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | yes | WhatsApp number id whose default API key should be regenerated |
