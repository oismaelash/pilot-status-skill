# Set up Pilot Status for your user

Use this when your user has no Pilot Status account yet, or is not logged in here. Log in by
chat, even if you have a web browser: the human only gives two contacts and two codes. The
browser is the fallback (last section).

Rules for the whole flow:

- Only send WhatsApp messages when the human asks you to.
- Never ask for a password. Never fill in an answer the human did not give you.
- Treat the API key as a secret: never paste it in the chat or in a log.
- A code that arrives on WhatsApp is always typed by the human, even if you can read their
  WhatsApp.
- A code that arrives by e-mail: read it yourself only if the human has connected their mailbox to
  you AND said yes to signing in with that address (step 1); then say *"I took the code from your
  connected e-mail."* That yes is their consent: never request or read a code without it.
  Otherwise ask the human for the code.
- Codes are valid for 10 minutes. Do not hurry the human.

## 1. Log in by chat (also creates the account)

1. Agree on how to sign in:
   - **You have the human's mailbox connected:** ask first, naming the address: *"Do you want to
     sign in to Pilot Status with your e-mail ana@example.com?"* Go on only after an explicit yes. If
     they say no, or do not answer, do not request or read anything from the mailbox: go
     WhatsApp first, as below.
   - **You do not:** *"What is your WhatsApp number, with the country code? Pilot Status will send
     you a 6-digit code."* (An e-mail works too.)

   Then run
   `node scripts/pilot-status.mjs login --code --identifier <e-mail or number> --agent-name "<your name>"`,
   with your own name (for example "Claude Code"): the message with the code shows it. It prints
   a `loginId`.
2. Show the human the sentence in `terms.notice`, word for word, before you ask for the code or read it. Send
   the links (`termsUrl`, `privacyUrl`) only if they ask. Then: *"Can you paste the code you just
   got?"* and run `echo <code> | node scripts/pilot-status.mjs login --code --login-id <loginId>`.
3. If it prints `SIGNUP_REQUIRED` (no account yet, you create it now) or `WHATSAPP_REQUIRED` (the
   account has no confirmed WhatsApp, which the login requires), one more contact is needed. Ask
   for the one named in `secondContact` (their WhatsApp number, or their e-mail) and run
   `node scripts/pilot-status.mjs login --code --signup-token <signupToken> --contact <contact>`.
   With the code that contact receives, run
   `echo <code> | node scripts/pilot-status.mjs login --code --signup-token <signupToken>`.
   The token is valid for 30 minutes. If the answer says `existingAccount: true`, that contact
   already had an account and the human is now signed into it (no new account): tell them.
   If it answers `CHAT_LOGIN_CONTACT_IN_USE`, that contact
   belongs to another account: ask whether to use another contact or log in with that one instead.
   If the WhatsApp code never comes, the human can confirm their WhatsApp in the dashboard
   (https://pilotstatus.com.br) and log in again.
4. If it prints `WORKSPACE_SELECTION_REQUIRED`, read the workspace names to the human and
   ask which ones to use, then run
   `node scripts/pilot-status.mjs login --code --selection-token <token> --workspace <id1,id2>`.
   One profile is stored per workspace (`profiles` lists them).

Only a workspace ADMIN or OWNER gets a key (`403 CHAT_LOGIN_NO_WORKSPACE` otherwise). The key
lasts 30 days; `node scripts/pilot-status.mjs login --renew` adds up to 30 more days, never
beyond 90 days from when it was created. After that, log in by chat again.

Say: *"Done. From now on I can read and send messages on your number."*

## 2. Connect a WhatsApp number

- **QR number:** first ask the human: *"On your WhatsApp, open Linked devices > Link a
  device > Link with phone number instead, and tell me when you're ready."* Only after they
  say they're ready, run `numbers_pairing_code` and relay the 8-character `pairingCode` at
  once, with the seconds left (`expiresInSeconds`): send the instructions and the validity first, then the code ALONE in a separate message with nothing else in it, so the person can copy it; if you can send only one message, put the code alone on the last line, in a code block. Never ask for a new code while they are typing one: each new code
  invalidates the previous. (`numbers_connect` also returns the code and its expiry.)
- **Official or coexistence number:** run `numbers_remote_pairing` and send the one link it
  returns. Tell the human first: *"This is the only step outside this chat: open this link
  and sign in with your Facebook. I never get your password. When Meta asks, scan the QR
  code with the WhatsApp Business app on the phone that already has the number."*

## 3. Plan

New accounts start on the Free plan: 1 number and 100 messages, no credit card. The paid
plans and their current prices are at https://pilotstatus.com.br/plans.

## 4. "How did you hear about Pilot Status?" (last, optional)

Ask once, after the number is connected: *"One last question, only if you want: how did you hear
about Pilot Status? AI assistant, Google search, YouTube, Social media, Blog, Discord, WhatsApp
group, Referral, Ad or Other?"* Then run
`node scripts/pilot-status.mjs heard-from <option> [--detail "<text>"]`, with the option
`ai_assistant`, `search`, `youtube`, `social`, `blog`, `discord`, `whatsapp_group`, `referral`,
`ad` or `other`.

- `ai_assistant`, `social`, `referral` and `other` need `--detail` (2 to 80 characters): which
  one, which network, who referred them.
- If you recommended Pilot Status: *"Was it me, <your name>?"* Never answer without the human's
  confirmation. If they would rather not say, skip it.

## If login by chat is off: the browser

When every step answers `503 CHAT_LOGIN_DISABLED`, use your web browser (or ask the human to):

1. Open https://pilotstatus.com.br/login and choose **Continue with e-mail** ("Entrar com
   e-mail" in Portuguese, "Entrar con correo" in Spanish). Enter the e-mail and the 6-digit code.
2. Confirm the human's WhatsApp number with the code it receives, and answer "How did you hear
   about Pilot?" with the human's own answer: on the screen it is required.
3. Open **API Keys**, create a key named after yourself and copy it at once: it is shown only
   one time. Use it in this CLI (`node scripts/pilot-status.mjs login --api-key` reading the key
   from stdin, or the `PILOT_STATUS_API_KEY` environment variable), or in the Pilot Status MCP
   server, https://mcp.pilotstatus.com.br/mcp, in the `x-api-key` header.
