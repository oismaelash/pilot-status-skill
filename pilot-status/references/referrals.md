# referrals

Commands of the `referrals` group. Run each with `pilot-status run <name> --json '<args>'`.

## `referrals_list`

read-only

List inbound messages that arrived from a Click-to-WhatsApp (CTWA) ad or post via GET /v1/referrals, newest first. Use this to answer 'which ad did this lead come from'. Meta attaches the origin to the FIRST message of a conversation only and never repeats it, so each result amounts to one conversation started by that ad. In practice only official-API (Meta) numbers have referrals. Filter with sourceId, sourceType ('ad'\|'post'), startDate/endDate and page/pageSize. Number-scoped API key required. Ad NAMES: rows also carry `adName`, `adsetName`, `campaignName`, `adsetId`, `campaignId` and `namesResolvedAt`, resolved from Meta's Marketing API and cached — nested inside `referral` on referrals_list, top-level on each `ads[]` entry of referrals_summary, so a name read at the wrong level looks absent when it is not. When a name is FILLED, use it — name the campaign in your answer instead of the raw id. When it is null, never invent or guess a campaign name: refer to the ad by `sourceId`, or by the `headline`/`sourceUrl` Meta sends with the click. `namesResolvedAt` is what tells you WHY a name is missing, and its three states need different answers: (a) null = we NEVER RESOLVED this ad — normally the advertiser has not shared their ad account with Pilot Status yet (or the click just arrived); the fix is for them to add the Pilot Status business PORTFOLIO as a partner with `ads_read` ('view performance') on that ad account in Meta Business Manager, after which the names fill in on their own; (b) set WITH names = resolved, and those names are a SNAPSHOT taken at that instant; (c) set WITHOUT names = we DID ask and Meta returned nothing — the ad was DELETED, or the grant is still missing or was revoked; do not report this as 'not resolved yet' and do not promise it will resolve, say the ad is unreachable and suggest checking whether it still exists. `sourceId` remains the OPAQUE but STABLE identity of the ad: names are EDITABLE in Meta and can differ between two calls, so never group, key or match ads by name, and never treat a renamed campaign as a new one. Privacy: on a redacted row the ad identity and the resolved names survive — they label the advertiser's own account, not a person — while ctwaClid, headline and body come back null with redacted:true. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `sourceId` | string | no | restrict to a single ad/post id (e.g. 120249828053880703) |
| `sourceType` | "ad" \| "post" | no | restrict to paid ads or organic posts |
| `startDate` | string | no | inclusive lower bound (ISO-8601) |
| `endDate` | string | no | inclusive upper bound (ISO-8601) |
| `page` | integer | no | 1-based page number |
| `pageSize` | integer | no | items per page (max 200) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `referrals_summary`

read-only

Aggregate Click-to-WhatsApp traffic per ad via GET /v1/referrals/summary, ordered by conversation count descending. Use this to answer 'which of my ads bring the most conversations'. IMPORTANT when reporting these numbers: `conversations` counts DISTINCT conversations (the lead count) and `messages` counts messages — two messages in one conversation are 1 conversation and 2 messages, so never present `messages` as the number of leads. `lastHeadline`/`lastSourceUrl` come from the newest message for that ad, because ad copy can be edited. The list is capped at 200 ads: when `truncated` is true the answer is PARTIAL and you must say so and suggest a narrower startDate/endDate. Number-scoped API key required. Ad NAMES: rows also carry `adName`, `adsetName`, `campaignName`, `adsetId`, `campaignId` and `namesResolvedAt`, resolved from Meta's Marketing API and cached — nested inside `referral` on referrals_list, top-level on each `ads[]` entry of referrals_summary, so a name read at the wrong level looks absent when it is not. When a name is FILLED, use it — name the campaign in your answer instead of the raw id. When it is null, never invent or guess a campaign name: refer to the ad by `sourceId`, or by the `headline`/`sourceUrl` Meta sends with the click. `namesResolvedAt` is what tells you WHY a name is missing, and its three states need different answers: (a) null = we NEVER RESOLVED this ad — normally the advertiser has not shared their ad account with Pilot Status yet (or the click just arrived); the fix is for them to add the Pilot Status business PORTFOLIO as a partner with `ads_read` ('view performance') on that ad account in Meta Business Manager, after which the names fill in on their own; (b) set WITH names = resolved, and those names are a SNAPSHOT taken at that instant; (c) set WITHOUT names = we DID ask and Meta returned nothing — the ad was DELETED, or the grant is still missing or was revoked; do not report this as 'not resolved yet' and do not promise it will resolve, say the ad is unreachable and suggest checking whether it still exists. `sourceId` remains the OPAQUE but STABLE identity of the ad: names are EDITABLE in Meta and can differ between two calls, so never group, key or match ads by name, and never treat a renamed campaign as a new one. Privacy: on a RELAY_ONLY number the counts and the resolved names stay correct and only lastSourceUrl/lastHeadline are null. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `startDate` | string | no | inclusive lower bound (ISO-8601) |
| `endDate` | string | no | inclusive upper bound (ISO-8601) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `referral_link_get`

read-only

Get the person's Indique e ganhe referral link via GET /v1/referral-link: the current `slug` and the three canonical landing-page `links` (`lp`: "home" \| "agents" \| "lines", each with its long `url`, always present, and an optional `shortUrl`, the short link to share, omitted when the workspace has no short link). Auto-creates the link on the first call. Separate from the Click-to-WhatsApp ad referrals tools (referrals_list / referrals_summary). Needs a tenant-scoped credential with a user behind it (OAuth/MCP token, account key, or a workspace key created by a current workspace member) and the referral program enabled for the workspace (403 REFERRAL_PROGRAM_OFF otherwise). Read-only.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `referral_link_update`

write · **needs --yes after the user confirms**

Change the person's Indique e ganhe referral-link slug via PATCH /v1/referral-link with `{ slug }`; answers the same `{ slug, links }` as referral_link_get (each link has the long `url` and, when available, a `shortUrl` to share). The slug must be 3-30 lowercase letters, digits and single hyphens, starting and ending with a letter or digit, and not reserved (400 INVALID_FORMAT / RESERVED); a slug ever used by another link is 409 TAKEN and old slugs keep resolving to the same link. Idempotent by value: setting the same slug returns 200 without spending quota; changes are limited to 3 per day (429 TOO_MANY_CHANGES with retryAfterSeconds). Needs `referrals:manage`, a tenant-scoped credential with a user behind it, and the referrals_custom_slug feature (403 FEATURE_OFF when off); no link is 409 NO_LINK. OVERWRITES the current slug: confirm with the user before calling.

| argument | type | required | description |
|---|---|---|---|
| `slug` | string | yes | New slug: 3-30 lowercase letters, digits and single hyphens, starting and ending with a letter or digit; not a reserved word |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
