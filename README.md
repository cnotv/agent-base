# agent-base

Shared agent skills, rules and workflows for every cnotv repository. One copy, read by both
Claude Code and Codex, so a procedure improved here improves everywhere.

| Path                                        | What it is                                                                          |
| ------------------------------------------- | ----------------------------------------------------------------------------------- |
| `plugins/workflow/skills/`                  | The shared skills, in the open Agent Skills format (`SKILL.md`)                     |
| `plugins/workflow/hooks/hooks.json`         | Claude Code hooks that report session status to Dashi, the agent dashboard          |
| `plugins/workflow/scripts/report-status.sh` | The reporter, shared with Codex's `notify`                                          |
| `plugins/workflow/scripts/block-session-links.sh` | Claude Code hook that refuses a commit or GitHub write carrying a claude.ai session or project link or a "Requested by" line |
| `AGENTS.base.md`                            | The shared agreements, copied into each repository's `AGENTS.md` as a managed block |
| `templates/`                                | Project facts, pull request and issue templates for a new repository                |
| `.github/workflows/pr-preview.yml`          | Reusable workflow: a screenshot, a video and a before screenshot per pull request   |

## Skills

| Skill             | Use when                                                              |
| ----------------- | --------------------------------------------------------------------- |
| `start`           | first, on every new request: picks the workflow and lists its steps   |
| `start-issue`     | before any code: the issue, main synced, the branch named             |
| `github-api`      | a `gh` command is refused, or before deciding GitHub is unreachable   |
| `open-pr`         | at the first commit, and again when validated                         |
| `verify`          | confirming a change works or looks right in the running app           |
| `finish-change`   | before claiming work is complete                                      |
| `journey-doc`     | every bug fix, complexity met or research finding                     |
| `security-audit`  | a security question, an alert, or a change to auth, input, deps or CI |
| `texture`         | UV mapping, texture painting, PBR maps, baking, or atlasing           |
| `rigging`         | skeletons, skinning, weight painting, constraints, or IK/FK setups    |
| `animation`       | keyframe animation, timing, spacing, walk cycles, or blend trees      |
| `shaders`         | writing, debugging, or optimizing GLSL, HLSL, or node-based shaders   |
| `materials`       | PBR materials, transparency, emission, or material graphs             |
| `models`          | 3D modeling, topology, retopology, LODs, or mesh optimization         |
| `post-processing` | bloom, SSAO, motion blur, DOF, colour grading, or tone mapping        |
| `performance`     | profiling, draw call reduction, GPU/CPU bottlenecks, or optimization  |
| `music-sound`     | music or a sound effect, rendered from Strudel to WAV or MIDI         |
| `sound-design`    | what a sound is made of, editing audio, or judging one unheard        |
| `audio-brief`     | converts a vague natural-language request into a structured brief for music or sound design |
| `grilling`        | a plan needs stress-testing: rounds of questions until every decision is settled |
| `grill-with-docs` | grilling that also keeps the glossary and records the decisions            |
| `to-spec`         | a grilled plan becomes the spec in the epic's body                    |
| `to-tickets`      | a spec is drafted into vertical-slice tickets the owner approves      |
| `split`           | approved tickets become sub-issues with blocked-by links and an `Agent:` line |
| `deploy-cloud`    | deploying to the Hetzner server behind its proxy, or backing up SQLite |
| `ui`              | control labels, explanations in tooltips, folded sections, popup arrows       |
| `visual-design-craft` | layout, typography, colour, style direction, illustration, picture books, or a design review |
| `designo-template` | a template for an artist or designer is wanted in Designo (picture book, zine, card, stationery): routes to the skill Designo's own MCP serves |
| `review-pr`       | a pull request is reviewed against the standards and its ticket, as one comment with a manual test |

Plugin skills are namespaced by the plugin: `/workflow:start`, `/workflow:open-pr`.

`grilling`, `grill-with-docs`, `to-spec`, `to-tickets` and `review-pr` are adapted from
[mattpocock/skills](https://github.com/mattpocock/skills) under the MIT License; the notice
is in `plugins/workflow/NOTICE.md`.

## Using it in a repository

### Claude Code

Add to the repository's `.claude/settings.json`, so every session, local or cloud, installs it.
`attribution` stops Claude Code from adding a session link, a `Co-Authored-By` trailer or a
"Generated with Claude Code" line to commits and pull requests:

```json
{
  "attribution": { "commit": "", "pr": "", "sessionUrl": false },
  "extraKnownMarketplaces": {
    "cnotv": { "source": { "source": "github", "repo": "cnotv/agent-base" } }
  },
  "enabledPlugins": {
    "workflow@cnotv": true
  }
}
```

Do not also copy the skills into the repository's `.claude/skills/`. Claude Code loads both,
as `open-pr` and `workflow:open-pr`, and the model picks between two texts that drift apart. A
local skill with the same name also hides what only that repository knows behind the generic
text. Put repository-specific knowledge in Project facts, or in a local skill whose name does
not collide, and list it under **Local skills**.

### Codex

```sh
codex plugin marketplace add cnotv/agent-base
codex plugin add workflow@cnotv
```

For session status, point Codex's `notify` at the same reporter in `~/.codex/config.toml`:

```toml
notify = ["sh", "/path/to/agent-base/plugins/workflow/scripts/report-status.sh", "codex"]
```

### What the reporter sends

With each event the reporter sends the branch, remote and folder, and, so Dashi can say what
started a session and what pays for it:

- **`X-Agent-Launcher`:** `CLAUDE_CODE_ENTRYPOINT` (cli, sdk-ts, claude-vscode, ...).
- **`X-Agent-Terminal`:** `TERM_PROGRAM`.
- **`X-Agent-App`:** the app that started the agent. On macOS it is the bundle id the app hands
  down. Elsewhere it is the nearest ancestor process that is not a shell or the runtime.
- **`X-Agent-Billing`:**
  - Claude Code: `api-key`, `bedrock`, `vertex`, `foundry` or `claude-login`.
  - Codex: `api-key` or `chatgpt-login`.
- **`X-Agent-Api-Host`:** the host of `ANTHROPIC_BASE_URL`, such as openrouter.ai.
- **`X-Dashi-Start-Id`:** `DASHI_START_ID`, which Dashi's runner sets on the sessions it starts.
- **`X-Agent-Cloud-Session`:** `CLAUDE_CODE_REMOTE_SESSION_ID`, the cloud session a hook runs in, so
  Dashi can show a routine's or cloud session's conversation and send to it. Empty elsewhere.

It sends kinds and hosts only. A key's value is never read into a header.

### AGENTS.md

Copy `AGENTS.base.md` between these markers in the repository's `AGENTS.md`, and add a
**Project facts** section from `templates/project-facts.md` below it. The workflow skills read
their commands, ports and paths from Project facts.

```markdown
<!-- agent-base:start -->

...contents of AGENTS.base.md...

<!-- agent-base:end -->
```

Dashi compares the block with `AGENTS.base.md` and opens a pull request when it
drifts. Never edit the block in the repository.

### Pull request preview

```yaml
# .github/workflows/pr-preview.yml in the repository
name: PR preview
on:
  pull_request:
jobs:
  preview:
    uses: cnotv/agent-base/.github/workflows/pr-preview.yml@main
    with:
      start-command: pnpm dev --port 5317 --strictPort
      port: 5317
```

A `Preview route: /some/route` line in the pull request body records that route instead of
the default. When the feature is folded away or below the fold, `Preview click: <selector>`
lines (up to five, clicked in order) unfold it and one `Preview show: <selector>` line scrolls
it to the top before the screenshot. A selector that matches nothing fails the recording.

`Preview step: <caption>` lines (up to ten, in body order) turn the video into a narrated
walkthrough: each caption appears as a subtitle with a `Step N of M` badge before its action,
so step 1 narrates the first click, step 2 the second, and the `Preview show:` comes after the
clicks. A step with no action left still shows before the screenshot, and an action with no
step still runs. Whenever at least one step exists, the video also shows a
custom cursor that glides to each clicked element and a red ripple on every click, making the
interaction visible on a runner with no real mouse. The overlays are removed before the
screenshot, so the still image stays clean.

The workflow then stops the app, starts the base branch the same way, and takes `before.png`
of the same route with the same clicks, so Dashi can show the change as before and after. On
the base branch a selector that matches nothing is skipped, since the feature may not exist
yet. Nothing on the base branch can fail the preview: if it doesn't install, start or record,
the artifact just has no `before.png`. `compare-with-base: false` turns it off.

### Session status

The hooks do nothing unless `DASHI_URL` is set. With it (and `DASHI_TOKEN`), every session start, prompt, notification, stop and end is posted
to [Dashi](https://github.com/cnotv/dashi), with the branch and remote, so it can link sessions
to issues and pull requests. `AGENT_DASHBOARD_URL` and `AGENT_DASHBOARD_TOKEN`, the names from
before the rename to Dashi, still work when the new ones are unset.

## Developing

```sh
npm install
npm run typecheck
npm run lint
npm test
claude plugin validate .
```
