# pricing

Commands of the `pricing` group. Run each with `pilot-status run <name> --json '<args>'`.

## `meta_pricing_get`

read-only

Get the published Meta / WhatsApp Business Platform per-message rate for a single market + currency + category, via GET /v1/meta/pricing. This is Meta's public rate card (NOT the tenant's real billing). Call with NO arguments to discover the available markets (code + name), currencies and categories. Provide `market` + `currency` + `category` together to get the flat price; add `tiers: true` to also get the volume tiers (cheaper price at higher monthly volume).

| argument | type | required | description |
|---|---|---|---|
| `market` | string | no | Market code: ISO-3166 alpha-2 country (BR, GB, IN…), NAM (North America), or a region bucket (AFR, APAC, CEEU, LATAM, MDE, WEU, GLO). Omit to list markets. |
| `currency` | string | no | ISO 4217 currency (USD, BRL, EUR…). |
| `category` | string | no | marketing \| utility \| authentication \| service \| authentication_international. |
| `tiers` | boolean \| "true" \| "false" \| "1" \| "0" | no | Include the volume tiers (`volumeTiers`) in the response. |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
