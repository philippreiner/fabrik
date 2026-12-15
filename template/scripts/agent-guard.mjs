#!/usr/bin/env node

// A Claude Code PreToolUse hook for Bash (`.claude/settings.json`). Each
// refusal below is a mistake an agent made more than once; the message says
// what to do instead. Add a rule only for a command that destroyed work or
// hid a failure, with a test, and keep the list short: it runs on every call.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const RULES = [
  {
    // A reset discarded another session's uncommitted edits.
    test: (command) =>
      /\bgit\s+(?:reset\s+(?:\S+\s+)*--hard|checkout\s+(?:\S+\s+)*--\s+\.|clean\s+-\S*f)/.test(
        command,
      ),
    when: ({ dirty }) => dirty,
    message:
      "This worktree has uncommitted changes, and they may belong to another session. Read `git status`, commit them as a WIP commit or ask the user, then retry.",
  },
  {
    // A commit behind a piped test went through although the test failed.
    test: (command) => /\|[^|&;]*&&[^;]*\bgit\s+commit\b/.test(command),
    message:
      "A pipe hides the exit code of the command before it, so this commit would follow a failed check. Run the check on its own, then commit.",
  },
  {
    // Formatting a folder rewrote unrelated files.
    test: (command) =>
      /\bprettier\b[^;&|]*--write\b/.test(command) &&
      /\bprettier\b[^;&|]*\s(?:\.|\.\/|[\w@./-]+\/)(?=\s|$)/.test(command),
    message: "Format only the files you changed: name each path.",
  },
];

/** The message for the first rule a command breaks, or undefined. */
export function refusal(command, state) {
  for (const rule of RULES) {
    if (rule.test(command) && (rule.when?.(state) ?? true)) return rule.message;
  }
  return undefined;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const command = input.tool_input?.command ?? "";
  const dirty = () =>
    spawnSync("git", ["status", "--porcelain"], {
      cwd: input.cwd,
      encoding: "utf8",
    }).stdout.trim() !== "";
  const message = refusal(command, {
    get dirty() {
      return dirty();
    },
  });
  if (message) {
    console.error(message);
    process.exit(2);
  }
}
