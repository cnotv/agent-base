# Vite builds and dev servers

Each line is a question to answer with a location in the code, not a yes from memory. Apply it
when a `vite.config.*` file is present; the browser, hosting and container checklists still
apply on top.

## Environment variables

- **No secret behind the client prefix.** Every variable that carries the prefix (`VITE_` by
  default) is written into the bundle at build time and is readable by anyone who loads the
  site. List each `import.meta.env.VITE_*` use, then the `.env*` files and CI variables that
  feed it. A key that must stay private belongs behind a backend or edge function. A public
  identifier made for the browser (an analytics site ID, an error tracker's DSN) is not a
  finding; note it as accepted.
- **`envPrefix` is not widened.** An empty prefix, or one that also matches server-side
  variable names, exposes those variables to the client as well.
- **Local env files stay out of git**: `.env.local` and `.env.*.local` are ignored (the
  pattern `*.local` covers both), and none was ever committed. A secret found in history is
  rotated, not just deleted.
- **`define` carries public values only.** Whatever the config puts in `define` is replaced
  into the bundle as text.

## Dev server and preview server

These servers are for local work (see `ci-and-infra.md` for why they must not run a
deployment). Check the config for what a developer machine, a shared network or a container
exposes.

- **`server.host`** set to `true` or `0.0.0.0` listens on every interface, LAN and public
  addresses included. If a container or a phone test needs it, say who can reach that port.
- **`server.allowedHosts`** is an explicit list of names, never `true`. Vite's own
  documentation says `true` lets any website reach the dev server through DNS rebinding and
  download the source. `preview.allowedHosts` defaults to the same value, so check both. The
  list checks the Host header; it is not a login and not a firewall, so it does not make a
  published port private.
- **`server.cors`** is not `true`: that lets any website read the dev server's source and
  content from the visitor's browser. The default allows localhost only.
- **`server.fs.strict`** stays on (it is the default), and `server.fs.allow` names only the
  folders the app needs, because the dev server serves files outside the project root through
  `/@fs/` when that guard is off.
- **`server.proxy` rules** send fixed paths to fixed targets. A rule that points at an
  internal address, passes a caller-chosen target, or sets `secure: false` is for local use
  only.
- **The installed Vite is current.** The dev server has had advisories for reading files
  outside the allowed list. Check the lockfile version against the advisories (step 3 of the
  audit), even when no deployment runs a dev server.

## Built output

- **Scan `dist/` for secrets** without printing them: search for key prefixes and names such
  as `api_key`, `secret` and `token`, for example `grep -rIlE "(api[_-]?key|secret|token)" dist/`,
  then report file and kind only.
- **List the source maps**: `find dist -name '*.map'`. Any hit is a decision about public
  source (see `client.md`), not an accident.
- **Compare the bundle with the variable list.** A value in `dist/` that is not on the list of
  accepted public variables points at a `define` entry or a widened `envPrefix`.
