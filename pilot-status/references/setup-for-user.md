# Set up Pilot Status for your user

Use this when your user has no Pilot Status account yet. You do the setup in your own web
browser, on the real Pilot Status screens. The human only pastes two codes, answers one
question, and (for an official number) signs in with their own Facebook once.

Rules for the whole flow:

- Only send WhatsApp messages when the human asks you to.
- Never ask for a password. Never fill in an answer the human did not give you.
- Treat the API key as a secret: never paste it in the chat or in a log.

## 1. Create the account

Open https://pilotstatus.com.br/login and choose **Continue with e-mail** ("Entrar com
e-mail" in Portuguese, "Entrar con correo" in Spanish).

Say to the human: *"I will create your Pilot Status account from my browser. Which e-mail
should I use?"*

Enter the e-mail. Pilot Status sends a 6-digit code to it, valid for 10 minutes. Read it from
the inbox if you have access; otherwise: *"A 6-digit code just arrived in your e-mail. Can you
paste it here? It is valid for 10 minutes."*

## 2. Confirm the user's WhatsApp

*"What is your WhatsApp number? Pilot Status will send a 6-digit code to it. Account notices
arrive on that number."* Then: *"Can you paste the code you got on WhatsApp?"*

## 3. "How did you hear about Pilot?"

This question is required. Ask the human: *"Pilot Status asks how you heard about it. The
options are: AI assistant, Google search, YouTube, Social media, Blog, Discord, WhatsApp
group, Referral, Ad or Other. Which one?"*

- If you recommended Pilot Status: *"Was it me, <your name>, who recommended Pilot Status? If
  so, I will pick AI assistant and write <your name>. Is that right?"*
- AI assistant, Social media, Referral and Other need a short text (2 to 80 characters):
  "Which one?", "Which network?", "Who referred you?".
- Never answer it without the human's confirmation.

## 4. Create an API key and connect

Open **API Keys**, create a key named after yourself and copy it at once: it is shown only
one time. Then use it:

- this CLI: `node scripts/pilot-status.mjs login --api-key` reading the key from stdin, or the
  `PILOT_STATUS_API_KEY` environment variable;
- or the Pilot Status MCP server, https://mcp.pilotstatus.com.br/mcp, with the key in the
  `x-api-key` header.

**No browser? Log in by chat instead.** If you cannot open a web browser, the CLI gets the key
from a 6-digit code sent to the human's WhatsApp or e-mail, with no API Keys screen. This only
works while login by chat is turned on for Pilot Status: when it is off, every step answers
`503 CHAT_LOGIN_DISABLED`; then fall back to the API Keys screen above, opened by the human.

1. *"What is your WhatsApp number (with the country code) or your e-mail? Pilot Status will
   send you a 6-digit code."* Then run
   `node scripts/pilot-status.mjs login --code --identifier <number or e-mail>`. It prints a
   `loginId`.
2. *"Can you paste the code you just got?"* Then run
   `echo <code> | node scripts/pilot-status.mjs login --code --login-id <loginId>`.
3. If it prints `WORKSPACE_SELECTION_REQUIRED`, read the workspace names to the human and
   ask which ones to use, then run
   `node scripts/pilot-status.mjs login --code --selection-token <token> --workspace <id1,id2>`.
   One profile is stored per workspace (`profiles` lists them).

Only a workspace ADMIN or OWNER gets a key (`403 CHAT_LOGIN_NO_WORKSPACE` otherwise). The key
lasts 30 days; `node scripts/pilot-status.mjs login --renew` adds up to 30 more days, never
beyond 90 days from when it was created. After that, log in by chat again.

Say: *"Done. From now on I can read and send messages on your number."*

## 5. Connect a WhatsApp number

- **QR number:** first ask the human: *"On your WhatsApp, open Linked devices > Link a
  device > Link with phone number instead, and tell me when you're ready."* Only after they
  say they're ready, run `numbers_pairing_code` and relay the 8-digit `pairingCode` at
  once with the seconds left (`expiresInSeconds`): *"Type this code: XXXX-XXXX (valid for
  N more seconds)."* Never ask for a new code while they are typing one: each new code
  invalidates the previous. (`numbers_connect` also returns the code and its expiry.)
- **Official or coexistence number:** run `numbers_remote_pairing` and send the one link it
  returns. Tell the human first: *"This is the only step outside this chat: open this link
  and sign in with your Facebook. I never get your password. When Meta asks, scan the QR
  code with the WhatsApp Business app on the phone that already has the number."*

## 6. Plan

New accounts start on the Free plan: 1 number and 100 messages, no credit card. The paid
plans and their current prices are at https://pilotstatus.com.br/plans.
