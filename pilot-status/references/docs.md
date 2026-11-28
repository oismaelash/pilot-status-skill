# docs

Commands of the `docs` group. Run each with `pilot-status run <name> --json '<args>'`.

## `docs_search`

read-only

Search the Pilot Status documentation and get the 3–5 most relevant pages (title, URL, description). Call it when the user asks how to do something on Pilot Status, and when another tool returns an error — search the error code (e.g. MEDIA_TRANSCODE_FAILED). Portuguese or English queries.

| argument | type | required | description |
|---|---|---|---|
| `query` | string | yes | What to look for: a question, keywords or an error code. |
| `limit` | integer | no | Pages to return, 3–5 (default 5). |
