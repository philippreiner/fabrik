import assert from "node:assert/strict";
import { test } from "node:test";

import { refusal } from "./agent-guard.mjs";

const clean = { dirty: false };
const dirty = { dirty: true };

test("a hard reset over uncommitted changes is refused", () => {
  assert.match(refusal("git reset --hard origin/main", dirty), /uncommitted/);
  assert.match(refusal("git reset -q --hard HEAD~1", dirty), /uncommitted/);
  assert.match(refusal("git checkout -- .", dirty), /uncommitted/);
  assert.match(refusal("git clean -fd", dirty), /uncommitted/);
  assert.equal(refusal("git reset --hard origin/main", clean), undefined);
  assert.equal(refusal("git reset HEAD~1", dirty), undefined);
});

test("a commit chained behind a pipe is refused", () => {
  assert.match(
    refusal("pnpm test 2>&1 | tail -5 && git commit -m x", clean),
    /pipe/,
  );
  assert.equal(refusal("pnpm test && git commit -m x", clean), undefined);
  assert.equal(
    refusal("git log --oneline | head -3; git status", clean),
    undefined,
  );
});

test("prettier writes only named files", () => {
  assert.match(refusal("pnpm exec prettier --write .", clean), /changed/);
  assert.match(refusal("npx prettier --write apps/web/", clean), /changed/);
  assert.equal(
    refusal("pnpm exec prettier --write apps/web/routes/a.tsx b.md", clean),
    undefined,
  );
  assert.equal(refusal("pnpm exec prettier --check .", clean), undefined);
});
