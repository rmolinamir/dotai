#!/usr/bin/env bash
set -euo pipefail
root="$(pwd -P)"
test ! -L .agents/skills
test -d .agents/skills
test -L skills
test "$(cd skills && pwd -P)" = "$root/.agents/skills"
for dir in .claude/skills .config/opencode/skills; do
  test -L "$dir"
  test "$(cd "$dir" && pwd -P)" = "$root/.agents/skills"
done
for name in asd-ste100 codebase-design find-skills grilling orca-cli orchestration tdd; do
  test -f ".agents/skills/$name/SKILL.md"
  test -L ".codex/skills/$name"
  test "$(cd ".codex/skills/$name" && pwd -P)" = "$root/.agents/skills/$name"
done
