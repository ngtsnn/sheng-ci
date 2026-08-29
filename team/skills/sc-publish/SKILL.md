---
name: sc-publish
description: Publish Sheng Ci team artifacts — PRDs, specs, backlogs, test plans — to the team's source of truth in ClickUp, with a local-markdown fallback when the ClickUp connector is unavailable. Use when the user says "publish this", "put this in ClickUp", "share this with the team", or after a feature pipeline produces documents worth keeping.
---

# Sheng Ci — publish to source of truth

The team's source of truth is **ClickUp**, in the Sheng Ci workspace. This skill moves finished artifacts there.

## Step 1 — check the connector before promising anything

Call `clickup_get_workspace_hierarchy` first. It is read-only and cheap.

**Resolved 2026-08-28 — expect ClickUp to work.** Doc reads, search, doc writes and task writes are all confirmed working. Do **not** pre-emptively fall back to the repo.

Historical context, in case the symptom returns: a client-side validator regression in Claude ([claude-code#86142](https://github.com/anthropics/claude-code/issues/86142)) rejected any tool declaring `outputSchema` in JSON Schema draft-07, failing **before dispatch** so the call never reached ClickUp. It was not a misconfiguration and not a timeout — the earlier "times out at 60s" note in this file was a misdiagnosis. The fix is `~/.local/bin/mcp-schema-shim.js`, a stdio proxy that strips `outputSchema` from `tools/list`; it is wired into the desktop config's `clickup` entry.

If you see `invalid outputSchema` / `unsupported dialect` again, the shim is missing or its path is wrong (`~` does not expand in `claude_desktop_config.json` — the path must be absolute). Say so specifically rather than declaring ClickUp unreachable, do not retry the same call repeatedly, and do not tell the user their setup is wrong. Only then go to step 3.

## Step 2 — publish (connector working)

1. Resolve the target: find the Sheng Ci space, and the folder or list that should hold the doc.
2. `clickup_create_document` with the artifact title and `create_page: true`, then `clickup_create_document_page` with the markdown body (`content_format: "text/md"`).
3. For a multi-part artifact, create one page per section rather than one enormous page.
4. Updating an existing doc: `clickup_list_document_pages` to find the page, then `clickup_update_document_page` — do not create a duplicate.
5. Return the ClickUp URLs to the user.

## Step 3 — fallback (connector unavailable)

Do not lose the work. In order of preference:

1. **Keep it in the repo.** Artifacts already live under `docs/` in the Sheng Ci repo — commit them so they are versioned and shareable. Say plainly that ClickUp sync is pending.
2. **Write to the Claude project** with `project_write` so the content is visible across Claude surfaces and to teammates.
3. **Offer the browser route.** With Claude in Chrome, the docs can be created through the ClickUp UI in the user's logged-in session. Slower, but it works today.
4. **Hand over clean markdown** the user can paste, if they would rather do it themselves.

Always tell the user which route you took and why — never let a failed publish look like a successful one.

## Step 4 — record the mapping

Keep `docs/.publish-map.json` mapping local artifact paths to ClickUp doc IDs, so later runs update the right doc instead of creating a second copy.
