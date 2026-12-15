import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

// Claude Code and Codex read the same roles from two folders. The role text
// is one fact kept twice, so this test is what keeps it one: description and
// instructions match word for word. Model, effort, and tool limits belong to
// each runtime.
const CLAUDE = ".claude/agents";
const CODEX = ".codex/agents";

function roles(dir, extension) {
  return readdirSync(dir)
    .filter((name) => name.endsWith(extension))
    .map((name) => path.basename(name, extension))
    .sort();
}

function claudeRole(name) {
  const text = readFileSync(path.join(CLAUDE, `${name}.md`), "utf8");
  const [, frontmatter, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/u.exec(text);
  const description = /^description: "(.*)"$/mu.exec(frontmatter)[1];
  return { body: body.trim(), description };
}

function codexRole(name) {
  const text = readFileSync(path.join(CODEX, `${name}.toml`), "utf8");
  const description = /^description = "(.*)"$/mu.exec(text)[1];
  const body = /^developer_instructions = """\n([\s\S]*?)\n"""/mu.exec(text)[1];
  return { body: body.trim(), description };
}

test("Claude and Codex define the same roles with the same text", () => {
  assert.deepEqual(roles(CLAUDE, ".md"), roles(CODEX, ".toml"));
  for (const name of roles(CLAUDE, ".md")) {
    assert.deepEqual(claudeRole(name), codexRole(name), name);
  }
});
