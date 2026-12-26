# leads

Commands of the `leads` group. Run each with `pilot-status run <name> --json '<args>'`.

## `leads_list`

read-only

List leads captured from Meta Lead Ads Instant Forms (Facebook/Instagram) via GET /v1/leads, newest first. Leads arrive only from Facebook Pages linked to the key's WhatsApp number in the Pilot Status panel. Use this to answer 'which leads did my form/ad bring'. Filter with formId, adId, pageId, startDate/endDate (on the lead's Meta creation time) and page/pageSize (default 30, max 100). Returns {leads, total, page, pageSize}; `total` is the count for the filter, so use it (not the page length) when reporting how many leads there are. When the response carries notice 'PII_RELAY_ONLY' every lead on it is redacted. Number-scoped API key required. Each lead carries `id`, `pageName`, `formId`/`formName`, `adId`, `adName`, `adsetName`, `campaignName`, `platform` ('fb' = Facebook, 'ig' = Instagram, or null), `isOrganic`, `createdAt` (when the person submitted the form on Meta, not when we stored it), `fullName`, `email`, `phone` (as the person typed it), `fields` (every answer as {key, label, values}), `consentGiven`, `conversationId` (the WhatsApp conversation with this person, when one exists), `autoSendStatus` ('none'\|'pending'\|'sent'\|'skipped'\|'failed') with `autoSendReason`, and `redacted`. CONSENT: `consentGiven` has three states and they mean different things: true = the person ticked the WhatsApp consent checkbox; false = they explicitly left it unticked; null = UNKNOWN (the form has no consent checkbox configured, or it was not answered) — never report null as a refusal nor as consent. AD NAMES: `adName`, `adsetName` and `campaignName` are resolved from Meta and may be null (organic lead, ad account not shared with Pilot Status, or not resolved yet). When a name is null, never invent or guess a campaign name: refer to the ad by `adId`. PRIVACY: a redacted lead (redacted:true, e.g. a RELAY_ONLY number) still exists and still counts, but `fullName`, `email` and `phone` come back null and `fields` empty — say the personal data is unavailable instead of describing the form as blank. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `formId` | string | no | restrict to one Instant Form id |
| `adId` | string | no | restrict to one ad id |
| `pageId` | string | no | restrict to one Facebook Page id |
| `startDate` | string | no | inclusive lower bound (ISO-8601) |
| `endDate` | string | no | inclusive upper bound (ISO-8601) |
| `page` | integer | no | 1-based page number |
| `pageSize` | integer | no | items per page (default 30, max 100) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `leads_get`

read-only

Get one lead captured from a Meta Lead Ads Instant Form via GET /v1/leads/{id}, using the Pilot Status lead `id` returned by leads_list (not Meta's `leadgenId`). Returns {lead}; a lead of another number or one that was deleted answers 404 LEAD_NOT_FOUND. Number-scoped API key required. Each lead carries `id`, `pageName`, `formId`/`formName`, `adId`, `adName`, `adsetName`, `campaignName`, `platform` ('fb' = Facebook, 'ig' = Instagram, or null), `isOrganic`, `createdAt` (when the person submitted the form on Meta, not when we stored it), `fullName`, `email`, `phone` (as the person typed it), `fields` (every answer as {key, label, values}), `consentGiven`, `conversationId` (the WhatsApp conversation with this person, when one exists), `autoSendStatus` ('none'\|'pending'\|'sent'\|'skipped'\|'failed') with `autoSendReason`, and `redacted`. CONSENT: `consentGiven` has three states and they mean different things: true = the person ticked the WhatsApp consent checkbox; false = they explicitly left it unticked; null = UNKNOWN (the form has no consent checkbox configured, or it was not answered) — never report null as a refusal nor as consent. AD NAMES: `adName`, `adsetName` and `campaignName` are resolved from Meta and may be null (organic lead, ad account not shared with Pilot Status, or not resolved yet). When a name is null, never invent or guess a campaign name: refer to the ad by `adId`. PRIVACY: a redacted lead (redacted:true, e.g. a RELAY_ONLY number) still exists and still counts, but `fullName`, `email` and `phone` come back null and `fields` empty — say the personal data is unavailable instead of describing the form as blank. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `id` | string | yes | Pilot Status lead id (the `id` from leads_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
