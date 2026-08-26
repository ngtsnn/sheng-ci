---
name: sc-publish
description: Publish Sheng Ci team artifacts — PRDs, specs, backlogs, test plans — to the team's source of truth in ClickUp, with a local-markdown fallback when the ClickUp connector is unavailable. Use when the user says "publish this", "put this in ClickUp", "share this with the team", or after a feature pipeline produces documents worth keeping.
---

# Sheng Ci — publish to source of truth

The team's source of truth is **ClickUp**, in the Sheng Ci workspace. This skill moves finished artifacts there.

## Step 1 — check the connector before promising anything

Call `clickup_get_workspace_hierarchy` first. It is read-only and cheap.

**Known issue:** the ClickUp MCP server publishes its tool output schemas in JSON Schema **draft-07**, while some Claude clients validate against **2020-12 only**. When that mismatch is present, every ClickUp tool fails with an `invalid outputSchema` / `unsupported dialect` error before the call ever reaches ClickUp. This is not a misconfiguration on the user's side — `npx -y mcp-remote https://mcp.clickup.com/mcp` is the correct documented setup, and the connection and OAuth are fine.

A second failure mode was observed on 2026-08-26: tools that *do* pass schema validation (`clickup_search`, `clickup_get_document_pages`) reach the server and then **time out at 60s**.

If you see either failure, do not retry it repeatedly and do not tell the user their setup is wrong. Go to step 3.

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
