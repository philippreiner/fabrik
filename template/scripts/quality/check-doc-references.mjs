#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import process from "node:process";

// Guidance that names a file or a command is a cache of the repository. This
// check fails when the cache goes stale: a path that no longer exists, or a
// package script nobody defines. Plans are left out: they name files to come.
// Skills installed from upstream (`skills-lock.json`) follow their source.
const GUIDANCE = [
  /^(?:AGENTS|DESIGN|PRODUCT|README)\.md$/u,
  /(?:^|\/)AGENTS\.md$/u,
  /^docs\/(?!plans\/).*\.md$/u,
  /^\.agents\/skills\/.*\.md$/u,
  /^\.(?:claude|codex)\/agents\/.*\.(?:md|toml)$/u,
];
// A partial path, such as `core/tasks/write.ts` or `server/actions.ts`: a
// folder and a file with a source extension.
const PARTIAL =
  /^[\w@-][\w@.-]*(?:\/[\w@.$[\]-]+)+\.(?:cjs|css|js|json|jsonc|md|mjs|sh|toml|ts|tsx|yml)$/u;
// A placeholder, glob, or elision names a shape, not one file; a dot folder
// below the top level is local state Git ignores.
const SHAPE = /[<>*{}…|$\s]|\.\.\.|\/\./u;
const BUILTINS = new Set([
  "add",
  "audit",
  "create",
  "dlx",
  "exec",
  "init",
  "install",
  "link",
  "outdated",
  "publish",
  "remove",
  "run",
  "store",
  "test",
  "update",
  "why",
]);

function withoutAnchor(target) {
  return target.replace(/[#?].*$/u, "").replace(/:\d+(?::\d+)?$/u, "");
}

/** The repository paths and package scripts one guidance file names. */
function references(text, topLevel) {
  const paths = [];
  const scripts = [];
  const lines = text.split("\n");
  let fenced = false;
  for (const [index, line] of lines.entries()) {
    if (/^\s*```/u.test(line)) fenced = !fenced;
    const at = index + 1;
    for (const [, target] of fenced ? [] : line.matchAll(/\]\(([^)\s]+)\)/gu)) {
      if (!/^[a-z]+:|^[#/]/u.test(target) && !SHAPE.test(target)) {
        paths.push({ at, link: true, target: withoutAnchor(target) });
      }
    }
    const spans = fenced
      ? [line]
      : [...line.matchAll(/`([^`]+)`/gu)].map((match) => match[1]);
    for (const span of spans) {
      const target = withoutAnchor(span.trim());
      const [first, ...rest] = target.split("/");
      if (
        !fenced &&
        ((rest.length > 0 && topLevel.has(first)) || PARTIAL.test(target)) &&
        !SHAPE.test(target)
      ) {
        paths.push({ at, link: false, target });
      }
      for (const [, runner, filter, name] of span.matchAll(
        /\b(pnpm|npm run|yarn|bun run) (--filter \S+ )?([a-z][\w:-]*)/gu,
      )) {
        if (!filter) scripts.push({ at, name, runner });
      }
    }
  }
  return { paths, scripts };
}

/** Problems in one guidance file, as `file:line: message`. */
export function referenceProblems(
  file,
  text,
  { exists, scriptNames, topLevel, tracked },
) {
  const { paths, scripts } = references(text, topLevel);
  const here = path.dirname(file);
  // A skill, an app, or a package names its own files from its own folder.
  const home =
    /^(?:\.agents\/skills|apps|packages)\/[^/]+/u.exec(file)?.[0] ?? here;
  const problems = [];
  for (const { at, link, target } of paths) {
    const [first, ...rest] = target.split("/");
    const found = link
      ? exists(path.join(here, target))
      : exists(target) ||
        exists(path.join(home, target)) ||
        // `core/tasks/write.ts` is short for the package's `src/`.
        exists(path.join("packages", first, "src", ...rest)) ||
        tracked(target);
    if (!found) {
      problems.push(`${file}:${at}: no such path ${target}`);
    }
  }
  for (const { at, name, runner } of scripts) {
    if (!scriptNames(home).has(name) && !BUILTINS.has(name)) {
      problems.push(`${file}:${at}: no script ${runner} ${name}`);
    }
  }
  return problems;
}

function checkDocReferences(root) {
  const files = execFileSync("git", ["ls-files"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  })
    .split("\n")
    .filter(Boolean);
  const lock = path.join(root, "skills-lock.json");
  const upstream = existsSync(lock)
    ? Object.keys(JSON.parse(readFileSync(lock, "utf8")).skills)
    : [];
  const scriptsOf = (dir) => {
    const manifest = path.join(root, dir, "package.json");
    if (!existsSync(manifest)) return [];
    return Object.keys(
      JSON.parse(readFileSync(manifest, "utf8")).scripts ?? {},
    );
  };
  const context = {
    exists: (candidate) => existsSync(path.join(root, candidate)),
    // Root scripts, plus the scripts of the app or package the file sits in.
    scriptNames: (home) => new Set([...scriptsOf("."), ...scriptsOf(home)]),
    // A backticked path counts when it starts in a tracked top-level folder.
    topLevel: new Set(
      files.filter((file) => file.includes("/")).map((f) => f.split("/")[0]),
    ),
    // A partial path names a tracked file by its tail: `core/tasks/write.ts`.
    tracked: (tail) => files.some((file) => file.endsWith(`/${tail}`)),
  };
  return files
    .filter(
      (file) =>
        GUIDANCE.some((pattern) => pattern.test(file)) &&
        !upstream.some((name) => file.startsWith(`.agents/skills/${name}/`)) &&
        existsSync(path.join(root, file)),
    )
    .flatMap((file) =>
      referenceProblems(
        file,
        readFileSync(path.join(root, file), "utf8"),
        context,
      ),
    );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = checkDocReferences(process.cwd());
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) {
    console.error(
      "Guidance names a path or script that is gone. Fix the line or delete it.",
    );
  }
  process.exit(problems.length > 0 ? 1 : 0);
}
