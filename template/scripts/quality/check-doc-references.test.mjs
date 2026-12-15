import assert from "node:assert/strict";
import { test } from "node:test";

import { referenceProblems } from "./check-doc-references.mjs";

test("guidance names only paths and scripts that exist", () => {
  const context = {
    exists: (candidate) =>
      ["docs/runbooks/sandboxes.md", "apps/web/server/actions.ts"].includes(
        candidate,
      ),
    scriptNames: () => new Set(["quality"]),
    topLevel: new Set(["apps", "docs", "packages"]),
    tracked: (tail) => tail === "tasks/write.ts",
  };
  assert.deepEqual(
    referenceProblems(
      "apps/web/AGENTS.md",
      [
        "Run `pnpm quality`, then `pnpm --filter web routes` and `npm run gone`.",
        "See `server/actions.ts`, `tasks/write.ts`, `server/gone.ts`,",
        "`packages/core/src/<capability>/index.ts` and [x](../../docs/runbooks/sandboxes.md).",
        "`docs/gone.md` and the placeholder `[path to tokens]`.",
        "```",
        "![shot](screens/a-03.png)",
        "```",
      ].join("\n"),
      context,
    ),
    [
      "apps/web/AGENTS.md:2: no such path server/gone.ts",
      "apps/web/AGENTS.md:4: no such path docs/gone.md",
      "apps/web/AGENTS.md:1: no script npm run gone",
    ],
  );
});
