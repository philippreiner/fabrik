import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import {
  currentHolder,
  holdHeavyRun,
  readLock,
  removeStaleLock,
} from "./heavy-run.mjs";

const script = fileURLToPath(new URL("./heavy-run.mjs", import.meta.url));

const lockDirectory = mkdtempSync(join(tmpdir(), "heavy-run-lock-"));
process.on("exit", () =>
  rmSync(lockDirectory, { force: true, recursive: true }),
);

// A pid far above any live process.
const DEAD_PID = 2 ** 22 + 7;

function runUnderLock(seconds, lockFile = join(lockDirectory, "lock")) {
  return runScriptUnderLock(
    `setTimeout(() => {}, ${seconds * 1000})`,
    lockFile,
  );
}

function runScriptUnderLock(code, lockFile) {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [script, process.execPath, "-e", code],
      {
        env: {
          ...process.env,
          HEAVY_RUN: "",
          HEAVY_RUN_LOCK: lockFile,
          HEAVY_RUN_POLL_MS: "100",
        },
        stdio: "pipe",
      },
    );
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.on("exit", (code) => resolve({ code, output }));
  });
}

test("a second heavy run waits for the first and then runs", async () => {
  const started = Date.now();
  const first = runUnderLock(2);
  await delay(500);
  const second = await runUnderLock(0);
  const firstRun = await first;
  assert.equal(firstRun.code, 0);
  assert.equal(second.code, 0);
  assert.match(second.output, /waits for/);
  assert.ok(Date.now() - started >= 2000);
});

test("a lock whose holder died is taken over", async () => {
  const directory = mkdtempSync(join(tmpdir(), "heavy-run-"));
  const lockFile = join(directory, "lock");
  try {
    writeFileSync(lockFile, JSON.stringify({ pid: DEAD_PID, label: "gone" }));
    assert.equal(currentHolder(lockFile), undefined);
    const saved = process.env.HEAVY_RUN;
    delete process.env.HEAVY_RUN;
    try {
      await holdHeavyRun("test", { lockFile });
      assert.equal(currentHolder(lockFile).pid, process.pid);
    } finally {
      if (saved === undefined) delete process.env.HEAVY_RUN;
      else process.env.HEAVY_RUN = saved;
    }
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

// Failure: a waiter that read a lock before its holder was written, or two
// waiters that both saw a dead holder, removed a live lock and two heavy
// runs started at once.
test("runs racing for a dead holder's lock run one at a time", async () => {
  const directory = mkdtempSync(join(tmpdir(), "heavy-run-race-"));
  const lockFile = join(directory, "lock");
  const log = join(directory, "log");
  try {
    writeFileSync(lockFile, JSON.stringify({ pid: DEAD_PID, label: "gone" }));
    const work = `const fs = require("node:fs");
fs.appendFileSync(${JSON.stringify(log)}, "start\\n");
setTimeout(() => fs.appendFileSync(${JSON.stringify(log)}, "end\\n"), 300);`;
    const runs = await Promise.all(
      Array.from({ length: 4 }, () => runScriptUnderLock(work, lockFile)),
    );
    assert.deepEqual(
      runs.map((run) => run.code),
      [0, 0, 0, 0],
    );
    assert.deepEqual(
      readFileSync(log, "utf8").trim().split("\n"),
      Array.from({ length: 4 }, () => ["start", "end"]).flat(),
    );
    // Nothing is left beside the lock, the lock included.
    assert.deepEqual(readdirSync(directory), ["log"]);
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

// Failure: a waiter that read the dead lock moved or removed the fresh
// lock another waiter took after removing it, so two runs held the lock.
test("a waiter late with a dead lock's key leaves a fresh lock alone", () => {
  const directory = mkdtempSync(join(tmpdir(), "heavy-run-stale-"));
  const lockFile = join(directory, "lock");
  try {
    writeFileSync(lockFile, JSON.stringify({ pid: DEAD_PID, label: "gone" }));
    const dead = readLock(lockFile);
    // Waiter A read the dead lock; waiter B removed it and took the lock.
    assert.equal(removeStaleLock(lockFile, dead.key), true);
    writeFileSync(
      lockFile,
      JSON.stringify({ pid: process.pid, label: "fresh" }),
    );
    // A acts on what it read: the fresh lock stays where it is.
    assert.equal(removeStaleLock(lockFile, dead.key), true);
    assert.equal(currentHolder(lockFile)?.label, "fresh");
    assert.deepEqual(readdirSync(directory), ["lock"]);
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

test("only the waiter that claims a dead lock removes it", () => {
  const directory = mkdtempSync(join(tmpdir(), "heavy-run-claim-"));
  const lockFile = join(directory, "lock");
  try {
    writeFileSync(lockFile, JSON.stringify({ pid: DEAD_PID, label: "gone" }));
    const { key } = readLock(lockFile);
    // Another waiter holds the claim on this lock right now.
    writeFileSync(`${lockFile}.stale-${key}`, "1");
    assert.equal(removeStaleLock(lockFile, key), false);
    assert.equal(readLock(lockFile)?.key, key);
    rmSync(`${lockFile}.stale-${key}`);
    assert.equal(removeStaleLock(lockFile, key), true);
    assert.deepEqual(readdirSync(directory), []);
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

// Failure: a waiter killed while it held its claim leaves the claim, and
// every later run waits behind the dead lock for good.
test("clears a claim a killed waiter left, then removes the dead lock", () => {
  const directory = mkdtempSync(join(tmpdir(), "heavy-run-claim-"));
  const lockFile = join(directory, "lock");
  try {
    writeFileSync(lockFile, JSON.stringify({ pid: DEAD_PID, label: "gone" }));
    const { key } = readLock(lockFile);
    const claim = `${lockFile}.stale-${key}`;
    writeFileSync(claim, String(DEAD_PID));
    const minuteAgo = new Date(Date.now() - 60_000);
    utimesSync(claim, minuteAgo, minuteAgo);
    assert.equal(removeStaleLock(lockFile, key), false);
    assert.equal(removeStaleLock(lockFile, key), true);
    assert.deepEqual(readdirSync(directory), []);
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});
