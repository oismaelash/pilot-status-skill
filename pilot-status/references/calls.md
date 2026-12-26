# calls

Commands of the `calls` group. Run each with `pilot-status run <name> --json '<args>'`.

## `call_initiate`

write · **needs --yes after the user confirms**

Start a business-initiated WhatsApp voice call (BIC) via POST /v1/calls. Works on Meta Cloud API and web (Pilot Status) numbers. Meta: body { to, sdp } where sdp is the RFC 8866 OFFER produced by a WebRTC client (business side must use a=setup:active), and a prior user call permission is required (otherwise Meta 138006 → META_CALL_PERMISSION_REQUIRED — use call_permission_request first). Web numbers: body { to } only — NO sdp (media is handled server-side), no permission step and no Meta billing. Returns { id, externalCallId, status }. Billing: Meta BIC minutes are charged by Meta directly on the WABA (6s pulses, only when answered); Pilot Status does not charge.

| argument | type | required | description |
|---|---|---|---|
| `to` | string | yes | User phone to call (E.164, e.g. +5511999999999) |
| `sdp` | string | no | SDP offer (RFC 8866) from your WebRTC client — REQUIRED for Meta numbers, OMIT for web (Pilot Status) numbers |
| `bizOpaqueCallbackData` | string | no | Opaque data echoed back on the call.ended webhook |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `calls_list`

read-only

List the bound number's WhatsApp voice calls via GET /v1/calls, newest first. limit 1–100 (default 25); before = ISO 8601 cursor (only calls created strictly before that instant). DTOs never include SDPs. Meta Cloud API and web (Pilot Status) numbers.

| argument | type | required | description |
|---|---|---|---|
| `limit` | integer | no | Page size (default 25) |
| `before` | string | no | ISO 8601 cursor — only calls created strictly before this instant |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_get`

read-only

Get one call via GET /v1/calls/{callId}. The id may be the Pilot Status id (call_...) OR the provider call id (Meta wacid or the QR Code connection's call id). Set includeSdp: true to receive sdpOffer/sdpAnswer (needed e.g. to answer an inbound Meta call; always null on web numbers). Statuses: INITIATED, RINGING, ACCEPTED, REJECTED, COMPLETED, FAILED, MISSED. Meta Cloud API and web (Pilot Status) numbers.

| argument | type | required | description |
|---|---|---|---|
| `callId` | string | yes | Call id — the Pilot Status id (call_...) OR the provider call id (Meta wacid... or the QR Code connection's call id) |
| `includeSdp` | boolean \| "true" \| "false" \| "1" \| "0" | no | Include sdpOffer/sdpAnswer in the DTO (omitted by default) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_accept`

write · **needs --yes after the user confirms**

Answer an inbound (user-initiated) WhatsApp voice call via POST /v1/calls/{callId}/accept. Meta numbers: body { sdp } — the business-side SDP ANSWER from your WebRTC client (fetch the caller's SDP offer first with call_get includeSdp: true). Web (Pilot Status) numbers: no sdp — the call is answered with server-side audio (use call_play / call_realtime_session for media). Meta Cloud API and web numbers.

| argument | type | required | description |
|---|---|---|---|
| `callId` | string | yes | Call id — the Pilot Status id (call_...) OR the provider call id (Meta wacid... or the QR Code connection's call id) |
| `sdp` | string | no | SDP answer (RFC 8866) from your WebRTC client — REQUIRED for Meta numbers, OMIT for web numbers |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_reject`

write · **needs --yes after the user confirms**

Decline an incoming WhatsApp voice call via POST /v1/calls/{callId}/reject (no body). Meta Cloud API and web (Pilot Status) numbers.

| argument | type | required | description |
|---|---|---|---|
| `callId` | string | yes | Call id — the Pilot Status id (call_...) OR the provider call id (Meta wacid... or the QR Code connection's call id) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_terminate`

write · **needs --yes after the user confirms**

Hang up an active WhatsApp voice call via POST /v1/calls/{callId}/terminate (no body). The call.ended webhook carries the duration when the call was answered. Meta Cloud API and web (Pilot Status) numbers.

| argument | type | required | description |
|---|---|---|---|
| `callId` | string | yes | Call id — the Pilot Status id (call_...) OR the provider call id (Meta wacid... or the QR Code connection's call id) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_play`

write · **needs --yes after the user confirms**

Play an audio file into an active WhatsApp voice call via POST /v1/calls/{callId}/play. Body: { mediaUrl, hangupAfterPlay? } — a public http(s) URL of an .mp3/.wav/.opus file; when the call is not active yet the audio is queued and starts as soon as it connects. Set hangupAfterPlay: true for notification flows — the call ends automatically when playback finishes (no client-side timer). Host the audio on fast storage (e.g. S3/CDN): the backend downloads it before handing it to the media server, so a slow host delays the start of playback. Web (Pilot Status) numbers only — Meta numbers get 400 FEATURE_NOT_SUPPORTED (their media flows via WebRTC).

| argument | type | required | description |
|---|---|---|---|
| `callId` | string | yes | Call id — the Pilot Status id (call_...) OR the provider call id (Meta wacid... or the QR Code connection's call id) |
| `mediaUrl` | string | yes | Public http(s) URL of the audio file to play (.mp3, .wav or .opus) |
| `hangupAfterPlay` | boolean \| "true" \| "false" \| "1" \| "0" | no | End the call automatically when playback finishes (notification flows) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_realtime_session`

write · **needs --yes after the user confirms**

Open a short-lived full-duplex realtime media session on an active call via POST /v1/calls/{callId}/realtime-session. Body: { mode: "talk" \| "listen" } — talk sends audio AND receives the peer audio; listen only receives. Returns { wsUrl, token, expiresInSeconds }: connect a WebSocket to wsUrl and exchange RAW binary PCM16 LE audio frames (plain WebSocket transport, NOT WebRTC; the token is single-use, ~2 minutes). Web (Pilot Status) numbers only — Meta numbers get 400 FEATURE_NOT_SUPPORTED.

| argument | type | required | description |
|---|---|---|---|
| `callId` | string | yes | Call id — the Pilot Status id (call_...) OR the provider call id (Meta wacid... or the QR Code connection's call id) |
| `mode` | "talk" \| "listen" | yes | talk = send mic audio and receive; listen = receive only |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_settings_get`

read-only

Read the bound number's calling settings via GET /v1/calls/settings — the Meta `calling` object (status, call_icon_visibility, callback_permission_status, call_hours, ...). SIP credentials are never returned. Meta Cloud API numbers only (web numbers → 400 FEATURE_NOT_SUPPORTED; they need no enablement step).

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_settings_update`

write · **needs --yes after the user confirms**

Partially update the number's calling settings via PUT /v1/calls/settings. Fields: status (ENABLED\|DISABLED), call_icon_visibility (DEFAULT\|DISABLE_ALL), callback_permission_status (ENABLED\|DISABLED), call_hours (object — REPLACES the stored one entirely), voicemail. Numbers with a messaging tier under 2,000/day cannot enable calling (Meta 138015). Meta Cloud API numbers only (web numbers → 400 FEATURE_NOT_SUPPORTED).

| argument | type | required | description |
|---|---|---|---|
| `status` | "ENABLED" \| "DISABLED" | no | Enable/disable calling |
| `call_icon_visibility` | "DEFAULT" \| "DISABLE_ALL" | no | Call icon visibility in the user's WhatsApp |
| `callback_permission_status` | "ENABLED" \| "DISABLED" | no | Let users request a callback |
| `call_hours` | object | no | Calling-hours object (REPLACES the stored object entirely — Meta semantics) |
| `voicemail` | object | no | Voicemail settings object |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_enable`

write · **needs --yes after the user confirms**

Turn ON WhatsApp Business Calling for the bound number — a convenience wrapper over PUT /v1/calls/settings { status: "ENABLED" }. Numbers with a messaging tier under 2,000/day cannot enable calling yet (Meta 138015) and numbers missing the calls webhook / SIP pre-requisites are also refused (Meta 138018) — resolve those first and retry. Meta Cloud API numbers only (web numbers need no enablement step → 400 FEATURE_NOT_SUPPORTED). Returns the updated calling settings.

| argument | type | required | description |
|---|---|---|---|
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_permission_get`

read-only

Probe whether the business may call a user via GET /v1/calls/permissions?to=<phone>. Returns { permission: { status: no_permission\|temporary\|permanent, expiration_time? }, actions: [...] } with per-action limits (send_call_permission_request / start_call). Required before call_initiate on Meta numbers. Meta Cloud API numbers only (web numbers need no permission and get 400 FEATURE_NOT_SUPPORTED here).

| argument | type | required | description |
|---|---|---|---|
| `to` | string | yes | User phone to probe (E.164) |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |

## `call_permission_request`

write · **needs --yes after the user confirms**

Send the interactive call-permission request message via POST /v1/calls/permissions/request (valid inside the 24h service window). Body: { to, text? }. The user's answer arrives as the call.permission_updated webhook event. Meta limits apply (138009 → permission-request limit). Meta Cloud API numbers only (web numbers need no permission and get 400 FEATURE_NOT_SUPPORTED here).

| argument | type | required | description |
|---|---|---|---|
| `to` | string | yes | User phone (E.164) |
| `text` | string | no | Optional reason shown on the request |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
