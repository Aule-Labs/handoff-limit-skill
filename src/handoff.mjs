import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { HANDOFF_THRESHOLD_PERCENT, handoffRequired, lowestRemaining } from "./limits.mjs";

export const HANDOFF_FILENAME = "handoff.md";

function pad(value) {
  return String(value).padStart(2, "0");
}

function localStamp(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} local`;
}

function runwayLabel(snapshot) {
  if (!snapshot) return "unknown — no usage payload supplied";
  const tightest = lowestRemaining(snapshot);
  if (!tightest) return "unknown";
  const reset = tightest.resetAt ? `, resets ${tightest.resetAt}` : "";
  return `${tightest.remainingPercent}% left on ${tightest.name}${reset}`;
}

export function buildHandoff({
  agent = "unknown agent",
  model = "unknown model",
  project = process.cwd(),
  now = new Date(),
  snapshot = null,
  threshold = HANDOFF_THRESHOLD_PERCENT,
} = {}) {
  const triggered = snapshot ? handoffRequired(snapshot, threshold) : false;

  return `# Handoff

- **Agent:** ${agent}
- **Model:** ${model}
- **Written at:** ${localStamp(now)} (${now.toISOString()})
- **Project:** ${project}
- **Runway at handoff:** ${runwayLabel(snapshot)}
- **Trigger:** ${triggered ? `below ${threshold}% remaining` : `written manually (handoff is required below ${threshold}% remaining)`}

> This file is the baton for the next agent. Fill every section with concrete facts, paths, and commands — no TODO placeholders left behind.

## What I did in this run

- TODO: summarize the work completed in this run.

## What is left

- TODO: list the remaining tasks, in order.

## Not deployed

- TODO: what is built but not shipped, where it lives, and what blocks the deploy.

## Current project state

- TODO: branch, uncommitted changes, test/build status, running services, known breakage.

## Tools

- TODO: tools, CLIs, accounts, and access the next agent needs.

## Decisions

- TODO: decisions made this run and why, including alternatives rejected.

## Notes for the next agent

- TODO: the first command to run, and anything easy to get wrong.
`;
}

export function writeHandoff({ path = resolve(process.cwd(), HANDOFF_FILENAME), force = false, ...options } = {}) {
  const absolutePath = resolve(path);
  if (existsSync(absolutePath) && !force) {
    return { path: absolutePath, status: "exists" };
  }
  mkdirSync(dirname(absolutePath), { recursive: true });
  writeFileSync(absolutePath, buildHandoff(options));
  return { path: absolutePath, status: "created" };
}
