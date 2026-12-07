# dashboard

Commands of the `dashboard` group. Run each with `pilot-status run <name> --json '<args>'`.

## `dashboard_map`

read-only

Map of the Pilot Status web dashboard for agents: every screen with its path and menu entry, the buttons, menus, tabs and dialogs on it (labels in Portuguese, English and Spanish), the permission each action needs, the error messages the screen shows, and — when one exists — the public API endpoint (`v1`) and MCP tool (`mcp`) that do the same thing. Call it when the user asks how or where to do something IN THE DASHBOARD, why a button is missing (permission), or what an on-screen error means; prefer the `mcp` tool it names when you can act directly. `query` searches by intent (e.g. "regenerate API key", "convidar membro"); `screen` (an id such as "Numbers" or a path such as "/workspace-profile") returns that screen whole, or narrows `query` to it; no arguments lists the screens. Same data as https://pilotstatus.com.br/.well-known/pilot-status-dashboard-map.json. Read-only; calls no endpoint, so it needs no permission, key scope or number.

| argument | type | required | description |
|---|---|---|---|
| `query` | string | no | What the user wants to do or the error they see, in any of pt/en/es (e.g. "cancel phone line", "erro ao salvar webhook"). |
| `screen` | string | no | A screen id (e.g. "Numbers", "WorkspaceProfile") or a dashboard path (e.g. "/numbers"). Alone: the whole screen. With `query`: search only that screen. |
| `language` | "pt" \| "en" \| "es" | no | Return labels and messages only in this language (pt, en or es) and match only them. Omit for all three. |
| `limit` | integer | no | Screens to return for a query, 1–20 (default 5). |
