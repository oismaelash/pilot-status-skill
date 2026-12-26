# docs

Commands of the `docs` group. Run each with `pilot-status run <name> --json '<args>'`.

## `docs_search`

read-only

Search everything Pilot Status publishes: the API documentation, the blog and the public site pages (landing, plans and prices, use cases, legal, status), in Portuguese, English and Spanish. Returns the most relevant passages with title, public URL, type (doc, blog, page), language, date and an excerpt — cite the URL in the answer. Call it when the user asks how to do something on Pilot Status, whether there is an article or page about a subject, what a plan costs, and when another tool returns an error (search the error code, e.g. MEDIA_TRANSCODE_FAILED). Optional `type` and `language` narrow the search.

| argument | type | required | description |
|---|---|---|---|
| `query` | string | yes | What to look for: a question, keywords or an error code. |
| `type` | "doc" \| "blog" \| "page" | no | Only this kind of content: doc (API documentation), blog, or page (landing, plans, use cases, legal, status). |
| `language` | "pt-BR" \| "en" \| "es" | no | Only this language: pt-BR, en or es. Omit to search all. |
| `limit` | integer | no | Results to return, 1–20 (default 5). |
| `whatsappNumberId` | string | no | Target WhatsApp number id for number-scoped endpoints (sent as the x-whatsapp-number-id header; same selector the MCP and code mode accept). |
