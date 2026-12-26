# embed

Commands of the `embed` group. Run each with `pilot-status run <name> --json '<args>'`.

## `embed_sessions_create`

write · **needs --yes after the user confirms**

Mint a short-lived embed session token via POST /v1/embed/sessions, for the embeddable `chat` widget (inbox for given numbers) or the `connect` widget (pair/connect numbers) inside the caller's own web app. Returns 201 `{ token, whatsappNumberIds, allowedOrigins, expiresAt }` — the token is a bearer credential for the widget: hand it to the browser of the right user only, never log it. `allowedOrigins` are exact origins (`https://app.example.com`, no path) of the pages that mount the widget: their format is validated and they are kept in the session; access is given by the token itself. TTL default 15 min (chat) / 30 min (connect), max 3600 s. `chat` requires `messages:send` and, with a tenant-wide credential, `whatsappNumberIds` (a number key always embeds its own number); `connect` requires `numbers:connect` and a tenant-scoped credential (403 NUMBER_SCOPE_NOT_ALLOWED otherwise). Errors: 400 NUMBERS_REQUIRED, 404 NUMBER_NOT_FOUND (`missing` lists the ids).

| argument | type | required | description |
|---|---|---|---|
| `surface` | "chat" \| "connect" | yes | Which widget the session opens |
| `whatsappNumberIds` | string[] | no | Numbers the chat widget shows (required for `chat` with a tenant-wide credential) |
| `allowedOrigins` | string[] | yes | Exact origins of the pages that mount the widget, e.g. https://app.example.com |
| `brandingOverride` | object | no | Accepted (same fields as branding_upsert) and kept in the session, but the chat widget does not apply it today; for the connection page pass `branding` when creating the connection link |
| `ttlSeconds` | integer | no | Token lifetime in seconds |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
