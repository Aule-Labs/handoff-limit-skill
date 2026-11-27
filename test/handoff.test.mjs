import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { normalizeSnapshot } from "../src/limits.mjs";
import { buildHandoff, writeHandoff } from "../src/handoff.mjs";

const now = new Date("2026-11-27T12:34:56.000Z");

test("builds a handoff with run metadata and every required section", () => {
  const snapshot = normalizeSnapshot({
    provider: "codex",
    windows: [{ name: "weekly", remainingPercent: 3, resetAt: "2026-11-29T00:00:00.000Z" }],
  });

  const content = buildHandoff({
    agent: "Claude Code",
    model: "claude-sonnet-4-5",
    project: "/work/app",
    now,
    snapshot,
  });

  assert.match(content, /^- \*\*Agent:\*\* Claude Code$/m);
  assert.match(content, /^- \*\*Model:\*\* claude-sonnet-4-5$/m);
  const pad = (value) => String(value).padStart(2, "0");
  const localStamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  assert.match(content, new RegExp(`^- \\*\\*Written at:\\*\\* ${localStamp} local \\(2026-11-27T12:34:56\\.000Z\\)$`, "m"));
  assert.match(content, /^- \*\*Project:\*\* \/work\/app$/m);
  assert.match(content, /^- \*\*Runway at handoff:\*\* 3% left on weekly, resets 2026-11-29T00:00:00\.000Z$/m);
  assert.match(content, /^- \*\*Trigger:\*\* below 5% remaining$/m);
  for (const heading of [
    "What I did in this run",
    "What is left",
    "Not deployed",
    "Current project state",
    "Tools",
    "Decisions",
    "Notes for the next agent",
  ]) {
    assert.match(content, new RegExp(`^## ${heading}$`, "m"));
  }
});

test("writes handoff.md once and refuses to overwrite without force", () => {
  const workspace = mkdtempSync(join(tmpdir(), "handoff-limit-"));
  try {
    const path = join(workspace, "nested", "handoff.md");
    const first = writeHandoff({ path, agent: "Codex", model: "gpt-5", project: workspace, now });
    assert.equal(first.status, "created");
    assert.match(readFileSync(path, "utf8"), /\*\*Agent:\*\* Codex/);

    writeFileSync(path, "edited by the agent\n");
    const second = writeHandoff({ path, agent: "Codex", model: "gpt-5", project: workspace, now });
    assert.equal(second.status, "exists");
    assert.equal(readFileSync(path, "utf8"), "edited by the agent\n");

    const forced = writeHandoff({ path, force: true, agent: "Codex", model: "gpt-5", project: workspace, now });
    assert.equal(forced.status, "created");
    assert.match(readFileSync(path, "utf8"), /\*\*Agent:\*\* Codex/);
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
});
