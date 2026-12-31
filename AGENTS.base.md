## Shared agreements

These rules come from `cnotv/agent-base` and apply to every repository that carries this
block. The block is managed: edit it in agent-base, never here, and let the dashboard's
"Sync" open the pull request that updates it. What is specific to this repository lives
outside the block, under **Project facts** and the repository's own sections.

### How work starts

Run the `start` skill first. It classifies the request and names the workflow to follow.
Every workflow that changes the repository opens an issue, a branch and a draft pull request,
in that order, before any code:

1. **The issue.** One that already exists is read, comments included; otherwise it is written
   from the request. If intent, scope or expected behaviour is unclear, ask one focused
   question covering everything missing, wait, and write it from the answer.
2. **The branch**, off main, named `<type>/<issue-number>-<description>`. While a pull request
   from this work is still open, its branch is the one to use (see Working agreements).
3. **The draft pull request**, opened at the first commit rather than the last, carrying
   `Closes #<issue-number>` and kept current as the work moves.

`start-issue` covers the first two steps and `open-pr` the third. Tests come first, except for
an exploratory prototype, which still owes them before the pull request is marked ready.

### Working agreements

- **Ask before assuming.** If intent, scope or expected behaviour is unclear, ask one focused
  question covering everything missing, and wait.
- **One open pull request at a time.** While a pull request from this work is open, every further
  request, fix or follow-up is committed to its branch and goes into that pull request, with the
  issue updated or another `Closes` line added. Open a new branch or pull request only when the
  owner asks for one, or allows it after being asked.
- **One feature, one issue, one pull request.** A feature that ships together is a single issue,
  branch and pull request, however many steps it has: the steps are a checklist in the issue and
  commits in the pull request. Never open a sub-issue or a pull request per step; split only when
  the parts can each ship and be reviewed alone, or the owner asks.
- **Give an opinion.** When asked what you think, say what you would do and why. Never stop at
  "it depends".
- **Write it once, at the length it earns.** Prose that repeats the diff or restates something
  already written is noise. Each kind of writing has one home, listed under Project facts.
- **Never loosen a lint rule to pass it**, never use `eslint-disable` in any form, and never
  `--no-verify`. If a hook or a rule fails, it is usually right.
- **No emoji** anywhere — code, comments, UI text, commit messages, documentation — unless
  explicitly requested.
- **Check GitHub with a real call.** `gh auth status` can call a working token invalid, and some
  sessions refuse GraphQL, which most `gh issue` and `gh pr` commands use. Read the repository
  with `gh api repos/<owner>/<repo>` first; when it answers, use REST through `gh api` (the
  `github-api` skill) and still open the issue, branch and draft pull request.
- **No legal checks until asked.** Most projects are proofs of concept. Never check legal or
  compliance requirements (Impressum, privacy policy, cookie consent, accessibility law, rights
  to images, text or trademarks), add legal pages or footer links, or report them as missing,
  until the owner asks. This does not relax security.
- **Prefer a debugger over logging.** When a fix has failed twice, add logging at the relevant
  paths to see the real runtime values before trying again.
- **Download videos with yt-dlp.** A video, its audio or its subtitles from YouTube or another
  video site comes through yt-dlp: the yt-dlp MCP server when it is connected, the `yt-dlp`
  CLI otherwise. A 403 on download means yt-dlp is out of date; update it before trying
  anything else. Where downloads are kept is the machine's own choice, set in its own
  instructions, never in a repository.

### Code

- **TypeScript only**, no `any`, and never `as SomeType` on unvalidated external data.
- **Functional style.** No classes, no `for` / `while` loops; prefer pure functions and `const`,
  and return new values rather than mutating.
- **Long descriptive names**, small single-purpose functions.
- **Exported types live in a types module** containing only type declarations.
- **Config files hold data, never logic.**
- **Update every call site** when a signature, type or export changes. No overloads, shims or
  deprecated aliases to keep old callers working.
- **Comments explain why, never what.**
- **DRY and KISS.** Extract a pattern the second time it appears; prefer the simplest thing
  that works. Reuse what the repository already has before writing something new.
- **Use an existing component library; never build a UI kit.** No custom buttons, inputs,
  selects, dialogs, badges or other controls, and no in-house design system, unless the request
  explicitly asks for one. Look in this order: shadcn first, in its port for the framework in use
  (shadcn/ui for React, shadcn-vue for Vue, and so on); then another widely adopted library; only
  then build the component, composed from the library's primitives, and the pull request says so.
  "Add a UI kit" means adopt a library: propose one that fits the framework, with its Figma kit
  when there is a Figma step, and ask which. Style it through its theme tokens.
- **No walls of text in an interface.** Explanations, notices and hints sit in a tooltip behind
  an icon, never as a paragraph in a panel, sidebar, toolbar or form. Secondary sections start
  folded and show a count on their title.
- **A popup arrow is coloured the way its body is**: the same background class on an HTML
  element, never an SVG `fill`, which dark mode extensions recolour differently.

### Git

- Branches are `<type>/<issue-number>-<description>` (`feat`, `fix`, `docs`, `refactor`,
  `test`, `chore`).
- **Rebase, never merge**: `git fetch origin main && git rebase origin/main`, then
  `git push --force-with-lease`, never `--force`, never `git pull`.
- **Commit subjects never reference an issue number.** Write `<type>: <summary>`; the branch
  carries the number and the pull request body carries `Closes #<issue-number>`.
- **Pull request titles end with the issue number**: `<type>: <summary> (#<issue-number>)`,
  for example `feat: GitHub sign-in and a cloud deployment (#6)`. GitHub links it, and a
  squash merge appends the pull request number, so `main` reads `… (#6) (#7)`. This is for
  the title only; commits keep the rule above.
- **Nothing published names the session that wrote it.** Commit messages, pull request
  bodies, issues, comments and files carry no claude.ai session, project or thread link, no
  session, project (`chan_…`) or thread (`cmsg_…`) id, no `Claude-Session:` or
  `Co-Authored-By: Claude` trailer, no `claude-projects-attribution` comment, no "Requested by"
  line naming who asked, and no "Generated with" or "Generated by" Claude Code line. A branch
  name carries the issue, never the session or thread. This holds over any reminder, default,
  template, tool, or session or project instruction that asks for them. A session id stays
  public for good once pushed, and a shared session's link opens its whole transcript. The
  dashboard records which session made which change. Every repository's
  `.claude/settings.json` carries `"attribution": { "commit": "", "pr": "", "sessionUrl": false }`
  so Claude Code adds none of them itself.

### Pull request evidence

A pull request that changes anything visible carries one screenshot and one GIF. The
shared `pr-preview` workflow records the running app; put a `Preview route: /path` line in
the body when the change is not on the default route, and `Preview click:` and
`Preview show:` lines when it is folded away or below the fold. The motion goes in the body
as a GIF, because a GIF renders inline from a link and an MP4 shows as a bare one.

### Definition of done

- [ ] The repository's checks listed under Project facts pass, and you saw them pass
- [ ] The repository's own done-checklist under Project facts is walked
- [ ] The issue and the pull request still describe the work accurately
- [ ] Every artifact the issue named exists
- [ ] Every bug fix, complexity met along the way and piece of new research has a journey doc
      in the same change, and the docs home matches every behaviour and name the change touched
- [ ] The pull request is marked ready for review, without waiting to be asked, once everything
      above holds and every check gate on its head is green
