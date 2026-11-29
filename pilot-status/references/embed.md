# embed

Commands of the `embed` group. Run each with `pilot-status run <name> --json '<args>'`.

## `embed_sessions_create`

write

Mint a short-lived embed session token via POST /v1/embed/sessions, for the embeddable `chat` widget (inbox for given numbers) or the `connect` widget (pair/connect numbers) inside the caller's own web app. Returns 201 `{ token, surface, whatsappNumberIds, allowedOrigins, expiresAt }` — the token is a bearer credential for the widget: hand it to the browser of the right user only, never log it. `allowedOrigins` are exact origins (`https://app.example.com`, no path) allowed to frame the widget. TTL default 15 min (chat) / 30 min (connect), max 3600 s. `chat` requires `messages:send` and, with a tenant-wide credential, `whatsappNumberIds` (a number key always embeds its own number); `connect` requires `numbers:connect` and a tenant-scoped credential (403 NUMBER_SCOPE_NOT_ALLOWED otherwise). Errors: 400 NUMBERS_REQUIRED, 404 NUMBER_NOT_FOUND (`missing` lists the ids).

| argument | type | required | description |
|---|---|---|---|
| `surface` | "chat" \| "connect" | yes | Which widget the session opens |
| `whatsappNumberIds` | string[] | no | Numbers the chat widget shows (required for `chat` with a tenant-wide credential) |
| `allowedOrigins` | string[] | yes | Exact origins allowed to embed the widget, e.g. https://app.example.com |
| `brandingOverride` | object | no | Optional per-session branding override (same fields as branding_upsert) |
| `ttlSeconds` | integer | no | Token lifetime in seconds |
