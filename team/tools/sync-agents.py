#!/usr/bin/env python3
"""Generate tool-specific agent definitions from the neutral role charters.

Canonical source : team/roles/*.md   (flat frontmatter + charter body)
Generated        : .claude/agents/*.md    (YAML frontmatter, Claude Code)
                   .codex/agents/*.toml   (TOML, Codex CLI)

Edit the charters in team/roles/. Never edit the generated files -- they are
overwritten. Run this script after any change, and commit the results so
neither teammate has to run it just to use the repo.

Usage:
    python3 team/tools/sync-agents.py            # generate
    python3 team/tools/sync-agents.py --check    # verify in sync (CI / pre-commit)
"""
import sys
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "team" / "roles"
CLAUDE_OUT = ROOT / ".claude" / "agents"
CODEX_OUT = ROOT / ".codex" / "agents"

BANNER = "Generated from team/roles/{src} by team/tools/sync-agents.py. Do not edit."


def parse(path):
    """Flat frontmatter: one `key: value` per line, no nesting, no YAML dep."""
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        raise SystemExit(f"{path}: missing frontmatter")
    _, fm, body = text.split("---\n", 2)
    meta = {}
    for line in fm.splitlines():
        line = line.rstrip()
        if not line or line.lstrip().startswith("#"):
            continue
        if ":" not in line:
            raise SystemExit(f"{path}: cannot parse frontmatter line: {line!r}")
        k, v = line.split(":", 1)
        meta[k.strip()] = v.strip()
    for required in ("name", "description"):
        if required not in meta:
            raise SystemExit(f"{path}: frontmatter missing '{required}'")
    return meta, body.strip() + "\n"


def render_claude(meta, body, src):
    lines = ["---", f"# {BANNER.format(src=src)}", f"name: {meta['name']}",
             f"description: {meta['description']}"]
    if meta.get("claude_tools"):
        lines.append(f"tools: {meta['claude_tools']}")
    if meta.get("claude_model"):
        lines.append(f"model: {meta['claude_model']}")
    lines += ["---", "", body]
    return "\n".join(lines)


def toml_str(s):
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'


def render_codex(meta, body, src):
    # TOML multi-line basic string: escape backslashes, and any literal """.
    instructions = body.replace("\\", "\\\\").replace('"""', '\\"\\"\\"')
    out = [f"# {BANNER.format(src=src)}",
           f"name = {toml_str(meta['name'])}",
           f"description = {toml_str(meta['description'])}"]
    if meta.get("codex_sandbox"):
        out.append(f"sandbox_mode = {toml_str(meta['codex_sandbox'])}")
    if meta.get("codex_effort"):
        out.append(f"model_reasoning_effort = {toml_str(meta['codex_effort'])}")
    if meta.get("codex_model"):
        out.append(f"model = {toml_str(meta['codex_model'])}")
    out += ["developer_instructions = \"\"\"", instructions.rstrip(), "\"\"\"", ""]
    return "\n".join(out)


def main():
    check = "--check" in sys.argv
    sources = sorted(SRC.glob("*.md"))
    if not sources:
        raise SystemExit(f"no role charters found in {SRC}")
    CLAUDE_OUT.mkdir(parents=True, exist_ok=True)
    CODEX_OUT.mkdir(parents=True, exist_ok=True)

    stale, written = [], []
    for src in sources:
        meta, body = parse(src)
        name = meta["name"]
        targets = [(CLAUDE_OUT / f"{name}.md", render_claude(meta, body, src.name)),
                   (CODEX_OUT / f"{name}.toml", render_codex(meta, body, src.name))]
        for path, content in targets:
            rel = path.relative_to(ROOT)
            current = path.read_text(encoding="utf-8") if path.exists() else None
            if current == content:
                continue
            if check:
                stale.append(str(rel))
            else:
                path.write_text(content, encoding="utf-8")
                written.append(str(rel))

    if check:
        if stale:
            print("out of sync:")
            for s in stale:
                print(f"  {s}")
            print("\nrun: python3 team/tools/sync-agents.py")
            return 1
        print(f"in sync ({len(sources)} roles)")
        return 0

    print(f"{len(sources)} roles ->")
    for w in written:
        print(f"  wrote {w}")
    if not written:
        print("  (already up to date)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
