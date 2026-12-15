#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

// Shared context docs grew with every feature until they anchored agents to
// past shapes. A cap forces a pull request to retire a sentence before it adds
// one. Caps count words: a line cap only makes lines longer.
// Raise a cap only with the user's agreement.
const CAPS = {
  "PRODUCT.md": 1000,
  "AGENTS.md": 950,
  "DESIGN.md": 1000,
  "docs/architecture.md": 1700,
};
// Every Markdown file directly in a directory, or each skill's SKILL.md.
// A missing directory has nothing to cap.
const DIRECTORY_CAPS = {
  "docs/architecture": 1800,
  "docs/runbooks": 2300,
  "docs/development": 3700,
};
const SKILL_DIR = ".agents/skills";
const SKILL_CAP = 2000;
// Skills installed from upstream (`skills-lock.json`) follow their source.
const UPSTREAM_SKILLS = new Set(
  existsSync("skills-lock.json")
    ? Object.keys(JSON.parse(readFileSync("skills-lock.json", "utf8")).skills)
    : [],
);

function wordCount(file) {
  return readFileSync(file, "utf8").split(/\s+/).filter(Boolean).length;
}

const limits = Object.entries(CAPS)
  .concat(
    Object.entries(DIRECTORY_CAPS).flatMap(([dir, cap]) =>
      (existsSync(dir) ? readdirSync(dir) : [])
        .filter((name) => name.endsWith(".md"))
        .map((name) => [path.join(dir, name), cap]),
    ),
    (existsSync(SKILL_DIR)
      ? readdirSync(SKILL_DIR, { withFileTypes: true })
      : []
    )
      .filter((entry) => entry.isDirectory() && !UPSTREAM_SKILLS.has(entry.name))
      .map((entry) => [
        path.join(SKILL_DIR, entry.name, "SKILL.md"),
        SKILL_CAP,
      ]),
  )
  .filter(([file]) => existsSync(file));

const failures = limits
  .map(([file, cap]) => ({ file, cap, words: wordCount(file) }))
  .filter(({ words, cap }) => words > cap);

for (const { file, cap, words } of failures) {
  console.error(
    `${file}: ${words} words, cap ${cap}. Retire a sentence before adding one.`,
  );
}

process.exit(failures.length > 0 ? 1 : 0);
