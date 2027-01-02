# dotai

Shared instructions, skills, and commands for Codex, Claude Code, and OpenCode.
Keep reusable AI workflows in one place and link each app to them. Machine-specific
settings, credentials, sessions, caches, and Codex's built-in skills stay local.

## Layout

```text
AGENTS.md                     Shared agent instructions
skills/                       Compatibility symlink to .agents/skills/
.agents/skills/                Canonical reusable skills
commands/                     Explicit commands and custom prompt templates
apm.yml                       Pinned upstream skill sources
apm.lock.yaml                 Generated APM lockfile
mise.toml                     APM tool version
.github/workflows/            Skill validation
```

The repository includes relative symlinks for a home-directory worktree. You can
also keep the checkout in a separate directory and link it into your home directory
as shown below.

## Set up another machine

Requires macOS or Linux with symlink support, Git, and mise. Install the AI apps separately. Commands that inspect
or create GitHub pull requests also need the [GitHub CLI](https://cli.github.com/)
and `gh auth login`.

Clone the repository and install its CLI dependency:

```bash
git clone https://github.com/rmolinamir/dotai.git "$HOME/dotai"
cd "$HOME/dotai"
mise install
mise exec -- apm install --frozen
```

Review `AGENTS.md` and the skills before using them. If a destination below already
exists, merge or move its contents aside first. The helper refuses to replace it.
Run the following in Bash or Zsh:

```bash
(
  set -e
  DOTAI="$HOME/dotai"

  link() {
    if [ -e "$2" ] || [ -L "$2" ]; then
      printf 'Destination already exists: %s\n' "$2" >&2
      return 1
    fi
    ln -s "$1" "$2"
  }

  mkdir -p "$HOME/.agents" "$HOME/.claude" "$HOME/.codex/skills" \
    "$HOME/.config/opencode"

  link "$DOTAI/skills" "$HOME/skills"
  link "$DOTAI/commands" "$HOME/commands"

  link "$DOTAI/skills" "$HOME/.agents/skills"

  link "$DOTAI/AGENTS.md" "$HOME/.claude/CLAUDE.md"
  link "$DOTAI/skills" "$HOME/.claude/skills"
  link "$DOTAI/commands" "$HOME/.claude/commands"

  link "$DOTAI/AGENTS.md" "$HOME/.codex/AGENTS.md"
  link "$DOTAI/commands" "$HOME/.codex/prompts"
  for skill in "$DOTAI"/skills/*; do
    link "$skill" "$HOME/.codex/skills/$(basename "$skill")"
  done

  link "$DOTAI/AGENTS.md" "$HOME/.config/opencode/AGENTS.md"
  link "$DOTAI/skills" "$HOME/.config/opencode/skills"
  link "$DOTAI/commands" "$HOME/.config/opencode/commands"
)
```

These links expose the shared files to each app. Maintain skills from the dotai
checkout with the project-local commands below; no home-directory CLI state or
`HOME` override is needed.

Restart the apps after changing instructions, skills, or commands. To get later
updates, pull the checkout. Existing directory links expose the updated contents.

## Shared instructions

`AGENTS.md` asks agents to speak in plain English, explain code through short
examples, and keep responses proportionate to the task. It points to the
`asd-ste100` skill (deployed as `asd-ste100-skill/` by APM) for reports and substantial explanations, using its clarity
principles without requiring a rigid technical-writing style.

It also asks agents to bind development servers to a network interface, choose a
random available port for each start, and share a clickable host-IP URL in chat.
Agents must check the server locally and explain any limits on access from other
devices.

The same file is exposed as Codex's `AGENTS.md`, Claude Code's `CLAUDE.md`, and
OpenCode's `AGENTS.md`.

## Manage skills

APM deploys only to the real `.agents/skills/` directory. `skills/`, Claude and
OpenCode links expose those same files; Codex's individual skill links still
resolve through `skills/`. Do not deploy APM to the other harness targets.

```bash
mise exec -- apm install --frozen
mise exec -- apm deps list
mise exec -- apm update
```

Review upstream instructions and supporting files, and commit the generated
`apm.lock.yaml` and deployed files together. The old `.agents/.skill-lock.json`
is a frozen compatibility index, not an active update mechanism. Codex's `.system`
skills are outside APM's scope.

For an existing home-directory checkout, back up any untracked files in `skills/`
(including `skills/synced/`) outside the checkout before pulling the directory-to-link
migration. Restore them under `.agents/skills/` only after verifying the new link.
Never remove or overwrite local agent data to force a checkout.

## Commands and prompts

`commands/` is shared through Claude Code's and OpenCode's command directories,
and Codex's custom prompts directory. Tool-specific argument handling and
frontmatter can differ, so check compatibility when adding a command.

| Template | Purpose |
| --- | --- |
| `gh-pr` | Create a pull request from the current changes and return its URL |
| `pr-walkthrough` | Explain a PR with code examples, test coverage, and check results |

For example:

```text
# Claude Code / OpenCode
/pr-walkthrough 123 focus on authentication

# Codex custom prompts
/prompts:pr-walkthrough 123 focus on authentication
```

Codex does not load a `~/.codex/commands` directory. Its custom prompts are the
older mechanism; use skills for new portable workflows when appropriate.

## Automatic skill updates

Renovate follows the pinned upstream refs in `apm.yml` and refreshes the APM
lockfile and deployed files. Review every skill update PR before merging.

## What stays local

The root `.gitignore` uses a home-directory deny-by-default allowlist. In
particular, `.codex/config.toml`, `.codex/rules`, OpenCode's machine-specific
configuration, credentials, session history, databases, caches, dependencies,
and Codex's `.system` skills are excluded.

Upstream skills retain their own license terms and any bundled notices.

## Canonical checkout on development

On the `development` VM, `/home/rmolinamir` itself is this repository's Git
worktree. Verify `git remote get-url origin` before editing. Pull this checkout
instead of maintaining a second clone at `projects/dotai`.

Renovate checks APM dependencies, the mise tool and GitHub Actions on Mondays (UTC).
