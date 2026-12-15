#!/usr/bin/env node

// One heavy run at a time on this machine. Parallel agents each starting a
// browser suite or the integration suites can freeze a laptop, and two E2E
// runs collide on one port. A second run waits for the first instead. Runs
// started under a holder (its env carries HEAVY_RUN) pass straight through.
// Put it in front of each heavy script: `node scripts/heavy-run.mjs <command>`.

import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  closeSync,
  fstatSync,
  linkSync,
  openSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

// Tests point the lock elsewhere so they never wait behind a real run, and
// poll it faster so a waiting case takes no seconds.
const LOCK_FILE =
  process.env.HEAVY_RUN_LOCK ??
  join(tmpdir(), "heavy-run.lock");
const POLL_MS = Number(process.env.HEAVY_RUN_POLL_MS ?? 5000);
const HELD = "HEAVY_RUN";

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}

/**
 * The lock file as one read sees it: its holder (undefined when garbled) and
 * a key naming this very file, its holder's pid, inode and change time.
 * Undefined while there is no lock.
 */
export function readLock(lockFile) {
  let fd;
  try {
    fd = openSync(lockFile, "r");
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw error;
  }
  try {
    const { ino, mtimeMs } = fstatSync(fd);
    let holder;
    try {
      holder = JSON.parse(readFileSync(fd, "utf8"));
    } catch {
      holder = undefined;
    }
    return { holder, key: `${holder?.pid}-${ino}-${mtimeMs}` };
  } finally {
    closeSync(fd);
  }
}

/** The holder written in the lock file, or undefined when it is free. */
export function currentHolder(lockFile = LOCK_FILE) {
  const holder = readLock(lockFile)?.holder;
  return holder && alive(holder.pid) ? holder : undefined;
}

// A file beside the lock no other process names.
const besideLock = (lockFile, kind) =>
  `${lockFile}.${kind}.${process.pid}.${randomUUID()}`;

/**
 * Takes the lock if it is free. The holder is written to a file of our own
 * first and linked to the lock path, which fails while it exists, so a
 * reader never sees the lock without its holder.
 */
function tryLock(lockFile, holder) {
  const written = besideLock(lockFile, "new");
  writeFileSync(written, JSON.stringify(holder));
  try {
    linkSync(written, lockFile);
    return true;
  } catch (error) {
    if (error.code === "EEXIST") return false;
    throw error;
  } finally {
    rmSync(written, { force: true });
  }
}

const CLAIM_ABANDONED_MS = 10_000;

function claimAge(claim) {
  try {
    return Date.now() - statSync(claim).mtimeMs;
  } catch {
    return 0;
  }
}

/**
 * Removes the dead holder's lock file named by `key`, as `readLock` read it.
 * Of the waiters that read it, the one that creates its claim file removes
 * it, and only while the lock path still holds that very file: no one else
 * removes it, so no fresh lock can stand there in between, and a fresh lock
 * is never moved or removed. Returns whether this waiter held the claim.
 */
export function removeStaleLock(lockFile, key) {
  const claim = `${lockFile}.stale-${key}`;
  try {
    writeFileSync(claim, String(process.pid), { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    // A claim lives for microseconds; one this old is a waiter killed
    // while it held it, and would keep every run waiting.
    if (claimAge(claim) > CLAIM_ABANDONED_MS) rmSync(claim, { force: true });
    return false;
  }
  try {
    if (readLock(lockFile)?.key === key) rmSync(lockFile);
  } finally {
    // A waiter that claims the key later finds the lock changed.
    rmSync(claim, { force: true });
  }
  return true;
}

/**
 * Waits until no other heavy run holds the lock, then holds it until this
 * process exits. Returns the env for child processes.
 */
export async function holdHeavyRun(label, { lockFile = LOCK_FILE } = {}) {
  if (process.env[HELD]) return process.env;
  const holder = { pid: process.pid, label, cwd: process.cwd() };
  let announced = false;
  while (!tryLock(lockFile, holder)) {
    const lock = readLock(lockFile);
    if (!lock) continue;
    const written = lock.holder;
    if (!written || !alive(written.pid)) {
      // The holder died without cleaning up; another waiter removes it.
      if (!removeStaleLock(lockFile, lock.key)) await delay(100);
      continue;
    }
    if (!announced) {
      console.log(
        `[heavy-run] ${label} waits for "${written.label}" in ${written.cwd} (pid ${written.pid}).`,
      );
      announced = true;
    }
    await delay(POLL_MS);
  }
  const release = () => {
    if (currentHolder(lockFile)?.pid === process.pid) {
      rmSync(lockFile, { force: true });
    }
  };
  // A run killed by a signal leaves the file behind; the next run sees its
  // pid is gone and takes the lock.
  process.on("exit", release);
  process.env[HELD] = String(process.pid);
  return process.env;
}

// `node scripts/heavy-run.mjs <command> [args...]` runs a command under the lock.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, ...args] = process.argv.slice(2);
  const env = await holdHeavyRun([command, ...args].join(" "));
  const child = spawn(command, args, { env, stdio: "inherit" });
  child.on("exit", (code, signal) => {
    process.exitCode = code ?? (signal ? 1 : 0);
  });
}
