# CI, containers and deployment

Each line is a question to answer with a location in the code, not a yes from memory.

## GitHub Actions

- **Script injection**: no `${{ github.event.* }}`, `${{ github.head_ref }}` or other
  attacker-editable value (titles, bodies, branch names, commit messages) inside `run:`.
  Pass them through `env:` and quote the variable.
- **`pull_request_target` and `workflow_run`** never check out or run code from the pull
  request's head with secrets or a write token in scope.
- **`permissions:`** is declared at the top of every workflow, read-only by default, widened
  per job only where needed.
- **Third-party actions** come from maintained publishers, pinned to a release; for anything
  outside `actions/*` and well-known vendors, pin the commit SHA.
- **Actions that hold a deploy credential** (an SSH key, a cloud token, a registry write
  token) are pinned to a commit SHA, never to a branch such as `@master` or `@main`: a moved
  branch would run new code with the key in scope.
- **Secrets** are not echoed, not passed on the command line, and not available to workflows
  triggered from forks. A token needed inside a remote script is passed through the action's
  `envs` or `env`, not interpolated into the script text with `${{ secrets.* }}`.
- **Artifacts and caches** from untrusted runs are not trusted by privileged ones.
- **Self-hosted runners** are never used for public repositories' pull requests.

## Containers

- The image runs as a **non-root user**, from a small, maintained base image on a supported
  major version.
- **No secrets in layers**: nothing sensitive in `ARG`, `ENV`, or a `COPY` that a later layer
  deletes; `.dockerignore` excludes `.env`, `.git` and local data.
- **The runtime image runs a production server**, not a development or preview server. A
  command such as `vite`, `vite preview`, `next dev`, `webpack serve`, `ng serve` or
  `npm start` wrapping one of them in the image's `CMD`, or in the script it calls, is a
  finding. Serve the built files from a static server (Caddy, nginx) or from the app's own
  production server. Preview and dev servers are for local checks: they bind every
  interface, their host allowlist is not an access control, and they are not maintained
  against the hardening that a production server gets.
- **Published ports** are only the ones needed. In a compose file or `docker run -p`, an entry
  without an address (`"3000:3000"`) listens on every interface. Bind to `127.0.0.1` when
  only a proxy on the same host should reach it, or to the private address the proxy uses
  when it is elsewhere. Check each entry, and check `EXPOSE` plus `--host 0.0.0.0` in the
  process too.
- **Docker's published ports skip the host's own firewall rules**: they are added ahead of
  `ufw` and the usual `iptables` filter rules, so a rule that looks closed can still be open.
  Only a cloud-level firewall, a rule in the `DOCKER-USER` chain, or a loopback bind keeps a
  published port private.
- Build tools and dev dependencies are not in the runtime image.

## Deployment and hosts

- **Only a proxy is public**: databases, admin panels, debug ports and internal services
  listen on private interfaces or a container network.
- **Prove it from outside, not from the config.** From a machine that is not the host, request
  each published port on the host's public address. A connection that succeeds is a finding,
  whatever the compose file or firewall rules say. Only do this against hosts the user named
  and owns, per the auditor's rules.
- **TLS** everywhere a browser or client connects, with HSTS once it works.
- **Settings files** written on a server (`.env`) are readable by the service user only.
- **SSH** deploy keys are specific to the deploy, not a personal key, and the deploy user can
  do nothing beyond deploying.
- **Backups** of data that holds secrets are encrypted.
