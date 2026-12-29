# Retake

## Session Logs

Always commit `.claude-logs/` with your changes. Never edit or delete a log.

Logs are written by themselves into the main checkout: the lead's in
`.claude-logs/`, workers' in `.claude-logs/workers/`. So:
- Workers commit code only. Their logs are not in their own worktree.
- The lead commits the logs on `main` right after merging the work they cover.

## Git

- `main` always builds. Only the lead merges to it.
- One worker, one task, one branch, one worktree. Branch names: `feat/...`,
  `fix/...`. Two workers never edit the same files at the same time.
- Small commits. The message says what changed and why.
- Stage files by name and read `git diff --staged` before committing. Never
  commit `.env*` (except `.env.example`), recordings or build output.
- Before merging: read the diff, run typecheck, lint, tests and build.
- After merging: check the branch has nothing left over, then remove its
  worktree and branch.
- Never force-push or rewrite `main`.
