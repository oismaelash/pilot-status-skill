# branding

Commands of the `branding` group. Run each with `pilot-status run <name> --json '<args>'`.

## `branding_get`

read-only

Get the tenant's white-label branding (connect/remote-pairing pages) via GET /v1/branding. Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `branding_upsert`

write · **needs --yes after the user confirms**

Create or update tenant white-label branding via PUT /v1/branding. Send null to clear a field, omit a field to leave it unchanged. Tenant-scoped API key required.

| argument | type | required | description |
|---|---|---|---|
| `logoUrl` | string \| null | no |  |
| `primaryColor` | string \| null | no |  |
| `backgroundColor` | string \| null | no |  |
| `companyName` | string \| null | no |  |
| `subtitle` | string \| null | no |  |
| `supportUrl` | string \| null | no |  |
| `defaultRedirectUrl` | string \| null | no |  |
| `hidePilotStatusBranding` | boolean \| "true" \| "false" \| "1" \| "0" | no |  |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
