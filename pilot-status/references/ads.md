# ads

Commands of the `ads` group. Run each with `pilot-status run <name> --json '<args>'`.

## `ads_accounts_list`

read-only

List the Meta ad accounts connected to the workspace's numbers via GET /v1/ads/accounts, used to resolve ad, ad set and campaign NAMES for Click-to-WhatsApp and Lead Ads traffic. Returns {linked, candidates, partnerBusinessId, sharingLookup}. `linked[]` = {adAccountId, adAccountName, whatsappNumberId, linkedAt, sharingActive} (whatsappNumberId = the number the account is linked to; null on a legacy workspace-wide link): sharingActive true = the partner grant is live, false = the advertiser revoked or never completed it, null = we could NOT check (Meta unavailable or not configured) — never report null as revoked. `candidates[]` = {adAccountId, adAccountName, accountStatus}: accounts already shared with Pilot Status that provably belong to this workspace's own ad traffic (a new workspace usually has none; it can still link its own act_ id with ads_accounts_link). `sharingLookup` is ok \| unavailable \| not_configured. There is no login/consent step: access comes from PARTNER SHARING — the advertiser adds the Pilot Status business portfolio (`partnerBusinessId`) as a partner in Meta Business Manager. The advertiser must grant `ads_read` (view performance) on the ad account to that portfolio. Ads and Lead Ads belong to ONE official (Cloud API / WABA) WhatsApp number: a number that is not official is refused with 422 ADS_REQUIRE_OFFICIAL_NUMBER (QR numbers have no ads). A number-scoped key works on its own number; an account-wide key works on any number of the workspace. Needs the `integrations:manage` permission (workspace ADMIN or OWNER) — ANALYST and AGENT are refused. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | restrict to one WhatsApp number id (must be inside the credential's scope and official); omitted = every number in scope |

## `ads_accounts_link`

write · **needs --yes after the user confirms**

Connect one Meta ad account to ONE official WhatsApp number via POST /v1/ads/accounts, so its ads get names. This is a WRITE: it changes the workspace's configuration. The account must (1) be provably this number's — an ad from it brought a conversation to THIS number, or it was linked before — else 409 AD_ACCOUNT_NOT_PROVEN; and (2) already be shared with the Pilot Status portfolio as a partner, else 409 AD_ACCOUNT_NOT_SHARED (tell the user to finish the partner grant in Meta Business Manager). 502 ADS_LOOKUP_UNAVAILABLE = Meta could not be asked, retry later; 503 ADS_NOT_CONFIGURED = the installation has no ads integration; 409 AD_ACCOUNT_LINKED_TO_ANOTHER_NUMBER (with the current `whatsappNumberId`) = the account is already linked to another number of this workspace — unlink it there first; 403 NUMBER_NOT_IN_GRANT = the number is outside the credential's scope. Returns {link}. Ads and Lead Ads belong to ONE official (Cloud API / WABA) WhatsApp number: a number that is not official is refused with 422 ADS_REQUIRE_OFFICIAL_NUMBER (QR numbers have no ads). A number-scoped key works on its own number; an account-wide key works on any number of the workspace. Needs the `integrations:manage` permission (workspace ADMIN or OWNER) — ANALYST and AGENT are refused.

| argument | type | required | description |
|---|---|---|---|
| `adAccountId` | string | yes | Meta ad account id, e.g. act_1234567890 |
| `whatsappNumberId` | string | no | official WhatsApp number the account is linked to — REQUIRED with an account-wide (workspace) key; with a number-scoped key omit it (defaults to the key's number) |

## `ads_accounts_unlink`

write · **needs --yes after the user confirms**

Disconnect one Meta ad account from the workspace via DELETE /v1/ads/accounts/{adAccountId}. This is a WRITE: it changes the workspace's configuration. Soft disconnect: names already resolved stay, but NEW ads of that account stop getting names. 404 NOT_FOUND when it is not linked — with a number-scoped key, also when it is linked to ANOTHER number. Confirm with the user before calling unless they explicitly asked. Ads and Lead Ads belong to ONE official (Cloud API / WABA) WhatsApp number: a number that is not official is refused with 422 ADS_REQUIRE_OFFICIAL_NUMBER (QR numbers have no ads). A number-scoped key works on its own number; an account-wide key works on any number of the workspace. Needs the `integrations:manage` permission (workspace ADMIN or OWNER) — ANALYST and AGENT are refused.

| argument | type | required | description |
|---|---|---|---|
| `adAccountId` | string | yes | Meta ad account id, e.g. act_1234567890 |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `ads_summary`

read-only

Click-to-WhatsApp volume per ad via GET /v1/ads/summary, ordered by conversation count descending, each ad with its resolved names and `leadCount` (Meta Lead Ads leads the same ad produced, same number bound and date range). Use this for 'which ads bring the most conversations/leads'. IMPORTANT when reporting: `conversations` counts DISTINCT conversations and `messages` counts messages — never present `messages` as the number of leads. The list is capped at 200 ads: when `truncated` is true the answer is PARTIAL — say so and suggest a narrower startDate/endDate. Scope: an account-wide credential reports the whole workspace (narrow with whatsappNumberId); a credential bound to one number reports that number only. Needs `analytics:read`, which every role holds (ANALYST included); it carries no conversation content, and `lastHeadline`/`lastSourceUrl` are null for ads seen only on RELAY_ONLY numbers. Each `ads[]` entry is {sourceId, sourceType, conversations, messages, firstAt, lastAt, lastSourceUrl, lastHeadline, adName, adsetId, adsetName, campaignId, campaignName, namesResolvedAt, leadCount}; the response also has total, limit and truncated. Ad NAMES: rows also carry `adName`, `adsetName`, `campaignName`, `adsetId`, `campaignId` and `namesResolvedAt`, resolved from Meta's Marketing API and cached — nested inside `referral` on referrals_list, top-level on each `ads[]` entry of referrals_summary, so a name read at the wrong level looks absent when it is not. When a name is FILLED, use it — name the campaign in your answer instead of the raw id. When it is null, never invent or guess a campaign name: refer to the ad by `sourceId`, or by the `headline`/`sourceUrl` Meta sends with the click. `namesResolvedAt` is what tells you WHY a name is missing, and its three states need different answers: (a) null = we NEVER RESOLVED this ad — normally the advertiser has not shared their ad account with Pilot Status yet (or the click just arrived); the fix is for them to add the Pilot Status business PORTFOLIO as a partner with `ads_read` ('view performance') on that ad account in Meta Business Manager, after which the names fill in on their own; (b) set WITH names = resolved, and those names are a SNAPSHOT taken at that instant; (c) set WITHOUT names = we DID ask and Meta returned nothing — the ad was DELETED, or the grant is still missing or was revoked; do not report this as 'not resolved yet' and do not promise it will resolve, say the ad is unreachable and suggest checking whether it still exists. `sourceId` remains the OPAQUE but STABLE identity of the ad: names are EDITABLE in Meta and can differ between two calls, so never group, key or match ads by name, and never treat a renamed campaign as a new one. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | restrict to one WhatsApp number id (must be inside the credential's scope) |
| `startDate` | string | no | inclusive lower bound (ISO-8601) |
| `endDate` | string | no | inclusive upper bound (ISO-8601) |

## `lead_pages_list`

read-only

List the Facebook Pages linked for Meta Lead Ads capture, and the Pages that can be linked, via GET /v1/lead-pages. Returns {linked, candidates, configured, partnerBusinessId, candidatesLookup, eligibilityBlocker}. `linked[]` = {pageLinkId, pageId, pageName, whatsappNumberId, subscribedAt, subscriptionError, linkedAt, leadsCount}: subscribedAt null means Meta is NOT pushing new leads for that Page (subscriptionError says why; lead_pages_resync retries). `candidates[]` = {pageId, pageName, missingTasks}: Pages shared with Pilot Status whose owner business owns the WABA of one of the workspace's official numbers; missingTasks [] = ready to link, a list = Page tasks Pilot Status still lacks, null = could not check. `eligibilityBlocker` NO_OFFICIAL_NUMBER = no official (Meta) number to prove ownership, so there are no candidates. `candidatesLookup` is ok \| unavailable \| not_configured. There is no login/consent step: access comes from PARTNER SHARING — the advertiser adds the Pilot Status business portfolio (`partnerBusinessId`) as a partner in Meta Business Manager. Scope: a credential bound to one WhatsApp number (number-scoped key, or a tenant credential with a number selector) only sees and acts on that number's Page links; an account-wide credential sees the whole workspace. Ads and Lead Ads belong to ONE official (Cloud API / WABA) WhatsApp number: a number that is not official is refused with 422 ADS_REQUIRE_OFFICIAL_NUMBER (QR numbers have no ads). A number-scoped key works on its own number; an account-wide key works on any number of the workspace. Needs the `integrations:manage` permission (workspace ADMIN or OWNER) — ANALYST and AGENT are refused. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | restrict to one WhatsApp number id (must be inside the credential's scope and official); omitted = every number in scope |

## `lead_pages_link`

write · **needs --yes after the user confirms**

Link one Facebook Page to a WhatsApp number for Meta Lead Ads capture via POST /v1/lead-pages. This is a WRITE: it changes the workspace's configuration. New leads of the Page's Instant Forms are stored and attributed to that number, and a backfill of the last 90 days starts in the background. `whatsappNumberId` may be omitted only when the credential is bound to exactly one number. Refusals: 409 PAGE_ALREADY_LINKED (with pageLinkId), 409 PAGE_NOT_ELIGIBLE (with reason: NO_OFFICIAL_NUMBER, PAGE_NOT_SHARED, PAGE_BUSINESS_MISMATCH — or none when another workspace holds it), 409 PAGE_MISSING_PERMISSION (with missingTasks), 404 NUMBER_NOT_FOUND, 403 NUMBER_NOT_IN_GRANT, 502 LEADS_LOOKUP_UNAVAILABLE, 503 LEADS_NOT_CONFIGURED. Returns {link} (same shape as lead_pages_list `linked[]`). Scope: a credential bound to one WhatsApp number (number-scoped key, or a tenant credential with a number selector) only sees and acts on that number's Page links; an account-wide credential sees the whole workspace. Needs the `integrations:manage` permission (workspace ADMIN or OWNER) — ANALYST and AGENT are refused.

| argument | type | required | description |
|---|---|---|---|
| `pageId` | string | yes | numeric Facebook Page id (a `pageId` from lead_pages_list candidates) |
| `whatsappNumberId` | string | no | WhatsApp number that will receive the Page's leads |

## `lead_pages_update`

write · **needs --yes after the user confirms**

Move a Page link to another WhatsApp number of the workspace via PATCH /v1/lead-pages/{pageLinkId}. This is a WRITE: it changes the workspace's configuration. Only NEW leads follow; leads already captured keep their number. Returns {link, autoSendDisabled}: autoSendDisabled true means the new number sends a different kind of message (official template vs free text) or sits on another WABA, so every automatic message of the link's forms was turned OFF — tell the user and point them to lead_forms_update. Both the current and the target number must be inside the credential's scope (403 NUMBER_NOT_IN_GRANT); 404 NOT_FOUND / NUMBER_NOT_FOUND. Needs the `integrations:manage` permission (workspace ADMIN or OWNER) — ANALYST and AGENT are refused.

| argument | type | required | description |
|---|---|---|---|
| `pageLinkId` | string | yes | Pilot Status Page link id (`pageLinkId` from lead_pages_list) |
| `whatsappNumberId` | string | yes | target WhatsApp number id |

## `lead_pages_unlink`

write · **needs --yes after the user confirms**

Unlink a Facebook Page from Meta Lead Ads capture via DELETE /v1/lead-pages/{pageLinkId}. This is a WRITE: it changes the workspace's configuration. DESTRUCTIVE and IRREVERSIBLE: it ERASES every lead captured through this link (their personal data is deleted) and deletes the link's form configurations, and Meta stops sending the Page's leads. Returns {deletedLeads}. ALWAYS confirm with the user, stating how many leads will be erased (`leadsCount` in lead_pages_list), before calling. Scope: a credential bound to one WhatsApp number (number-scoped key, or a tenant credential with a number selector) only sees and acts on that number's Page links; an account-wide credential sees the whole workspace. Needs the `integrations:manage` permission (workspace ADMIN or OWNER) — ANALYST and AGENT are refused.

| argument | type | required | description |
|---|---|---|---|
| `pageLinkId` | string | yes | Pilot Status Page link id (`pageLinkId` from lead_pages_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `lead_pages_resync`

write · **needs --yes after the user confirms**

Re-pull the last 90 days of leads of a linked Page via POST /v1/lead-pages/{pageLinkId}/resync, and retry the Meta subscription when the link is not subscribed. This is a WRITE: it changes the workspace's configuration. Answers 202 {pageLinkId, subscribedAt?, subscriptionError?} and runs in the background; already stored leads are not duplicated. One resync per link every 10 minutes: 429 RESYNC_COOLDOWN carries retryAfterSeconds — wait, do not loop. 409 PAGE_NOT_ELIGIBLE (with reason) means the Page no longer qualifies and the link was flagged; 503 RESYNC_UNAVAILABLE / 502 LEADS_LOOKUP_UNAVAILABLE = try later. Scope: a credential bound to one WhatsApp number (number-scoped key, or a tenant credential with a number selector) only sees and acts on that number's Page links; an account-wide credential sees the whole workspace. Needs the `integrations:manage` permission (workspace ADMIN or OWNER) — ANALYST and AGENT are refused.

| argument | type | required | description |
|---|---|---|---|
| `pageLinkId` | string | yes | Pilot Status Page link id (`pageLinkId` from lead_pages_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `lead_forms_list`

read-only

List the Instant Forms of a linked Page with their lead configuration via GET /v1/lead-pages/{pageLinkId}/forms. Returns {forms, formsTruncated, numberIsOfficial, templates}. `forms[]` = {formId, formName, status, questions [{key, label, type, options}], consentCheckboxes [{key, text}], consentAvailable, config}: consentAvailable false means the checkbox list is UNKNOWN (could not be read), not empty; config is null when the form was never configured, else {formId, formName, consentDisclaimerKey, autoSendEnabled, templateId, freeText, variableMap, updatedAt}. `templates[]` = {id, name, variables}: the APPROVED templates the link's number can auto-send — only for an official (Meta) number (numberIsOfficial true); other numbers auto-send free text. Read this before lead_forms_update. 409 PAGE_MISSING_PERMISSION, 502 LEADS_LOOKUP_UNAVAILABLE, 503 LEADS_NOT_CONFIGURED. Scope: a credential bound to one WhatsApp number (number-scoped key, or a tenant credential with a number selector) only sees and acts on that number's Page links; an account-wide credential sees the whole workspace. Needs the `integrations:manage` permission (workspace ADMIN or OWNER) — ANALYST and AGENT are refused. All timestamps are UTC (ISO-8601). Before showing any date/time to the user, ask which timezone they want it displayed in (the data is UTC by default) and convert accordingly.

| argument | type | required | description |
|---|---|---|---|
| `pageLinkId` | string | yes | Pilot Status Page link id (`pageLinkId` from lead_pages_list) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `lead_forms_update`

write · **needs --yes after the user confirms**

Save (create or REPLACE) one form's lead configuration via PUT /v1/lead-pages/{pageLinkId}/forms/{formId}. This is a WRITE: it changes the workspace's configuration. With autoSendEnabled true the platform sends a WhatsApp message to every NEW lead of the form automatically, WITHOUT a human — confirm the message and the consent checkbox with the user before calling. Rules: auto-send requires consentDisclaimerKey (a `consentCheckboxes[].key` from lead_forms_list; 400 CONSENT_REQUIRED); an official number requires an APPROVED template (templateId from lead_forms_list `templates`) and freeText null (400 TEMPLATE_REQUIRED / TEMPLATE_NOT_ELIGIBLE / FREE_TEXT_NOT_ALLOWED); any other number requires freeText with {{placeholders}} and templateId null (400 FREE_TEXT_REQUIRED / TEMPLATE_NOT_ALLOWED); every template variable or placeholder must be mapped in variableMap (400 VARIABLES_UNMAPPED with missingVariables). variableMap maps a variable name to {source:'field', key:<question key>} or {source:'static', value:<text>}. Returns {config}. Scope: a credential bound to one WhatsApp number (number-scoped key, or a tenant credential with a number selector) only sees and acts on that number's Page links; an account-wide credential sees the whole workspace. Needs the `integrations:manage` permission (workspace ADMIN or OWNER) — ANALYST and AGENT are refused.

| argument | type | required | description |
|---|---|---|---|
| `pageLinkId` | string | yes | Pilot Status Page link id (`pageLinkId` from lead_pages_list) |
| `formId` | string | yes | numeric Instant Form id (from lead_forms_list) |
| `consentDisclaimerKey` | string \| null | yes | key of the form's WhatsApp consent checkbox, or null |
| `autoSendEnabled` | boolean \| "true" \| "false" \| "1" \| "0" | yes | true = message every new lead automatically |
| `templateId` | string \| null | yes | APPROVED template id (official numbers only), or null |
| `freeText` | string \| null | yes | free-text message with {{placeholders}} (non-official numbers only), or null |
| `variableMap` | object | no | variable name → {source:'field', key} \| {source:'static', value} |
| `formName` | string \| null | no | display label of the form |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
