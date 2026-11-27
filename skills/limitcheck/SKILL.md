---
name: limitcheck
description: Check remaining provider runway before long coding-agent work, plan around weekly or monthly rate limits, and write handoff.md when less than 5% remains.
---

# Limitcheck runway check

Use this before starting any task that may take more than one meaningful action. The goal is to protect the agent's remaining provider quota, especially the weekly or monthly window—not to make the human inspect a dashboard.

## Run the check

```bash
limitcheck status --json
```

If the workspace or harness exposes a provider payload in `LIMITCHECK_SNAPSHOT`, the command reads it automatically. Otherwise, use the provider adapter or native usage command already available to the harness and pipe its JSON into the command:

```bash
printf '%s' "$USAGE_JSON" | limitcheck status --json --provider codex
```

Never invent a limit value. If there is no usage source, report that the check is unavailable and continue only when the task is safe to start without quota information.

## Decide how much work to do

1. Read every `windows[]` entry in the JSON.
2. Treat `weekly`, `monthly`, `secondary`, and similarly long-lived windows as hard runway. Do not look only at the shortest window.
3. Use the lowest `remainingPercent` as the conservative runway for the task.
4. Above 25%: proceed, but checkpoint before a long multi-step operation.
5. Between 10% and 25%: reduce scope, split the work, and save a checkpoint.
6. At or below 10%: avoid starting a large task; finish a small safe step or wait for the relevant `resetAt`.
7. Below 5% (`handoff.required` is `true`): stop starting new work and write a handoff before the run ends.
8. Keep the status summary short. Say which window is tight and when it resets; do not dump the full payload unless asked.

## Write the handoff below 5%

The status JSON reports `handoff.required: true` when the lowest remaining window is under 5%. When that happens:

1. Create the file with the agent and model that did the work:

   ```bash
   limitcheck handoff --agent "<agent name>" --model "<model id>"
   ```

   Add `--file usage.json` if the payload is in a file. Write to another location with `--path <dir>` or `--output <file>`.

2. Fill in every section of `handoff.md`: what the run did, what is left, what is not deployed, the current project state (branch, uncommitted work, test/build status, running services), tools and access needed, decisions made, and notes for the next agent.
3. Leave no `TODO` placeholders. Use concrete paths, commands, and timestamps.
4. Tell the user the handoff is written, where it is, and which window triggered it.

Do not overwrite an existing handoff with `--force` unless the user asks; without `--force` the command leaves the existing file untouched.

The command is intentionally shell-and-JSON only so the same behavior works in Codex, Claude Code, Cursor, OpenCode, CrocBot, and custom harnesses.
