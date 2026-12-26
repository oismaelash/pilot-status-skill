# analytics

Commands of the `analytics` group. Run each with `pilot-status run <name> --json '<args>'`.

## `analytics_dashboard`

read-only

Get message analytics (sent/delivered/read/failed series + totals) for the key's WhatsApp number via GET /v1/analytics/dashboard. Day buckets default to UTC — pass `timezone` (IANA, e.g. America/Sao_Paulo) to bucket in the user's zone. Number-scoped API key required. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `period` | "7d" \| "30d" \| "90d" | no | Reporting window (default 30d) |
| `timezone` | string | no | IANA timezone for day bucketing (default UTC); ask the user their timezone |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
