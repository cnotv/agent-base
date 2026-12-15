# Static and single page app hosting

Each line is a question to answer with a location in the code or config, not a yes from
memory. Reference implementation: cnotv/generative-art#432.

## Serving the build from a container

Applies when the site is not on a static host but in a container the team runs. See
`ci-and-infra.md` for why the runtime must not be a dev or preview server.

- **Check**: find what the image's `CMD` starts and what the `package.json` script it calls
  runs. A bundler command (`vite`, `vite preview`) is a finding.
- **Fix**: build in one stage and copy the output into a small static server image (a
  multi-stage Dockerfile ending in Caddy or nginx), listening on one port.
- **What the preview server did without being told**, to configure on the replacement and
  compare before and after (`curl -sI` on a real route, a deep link, a missing path and a
  missing asset):
  - the fallback for deep links on a single page app, and a real 404 for paths that are not
    routes (see the next section);
  - compression, and long `Cache-Control: immutable` on hashed asset files only, never on the
    HTML;
  - the `Content-Type` of every asset, including `.wasm`, models and fonts;
  - how pre-rendered route files are found (`/route/index.html` or `/route.html`).
- **Add** `X-Content-Type-Options: nosniff` and a `Referrer-Policy`; add `frame-ancestors` or
  `X-Frame-Options` unless the pages are meant to be embedded.
- **Verify** on the running image before merging, then request the published ports from
  outside after the deploy.

## Unknown paths must not look like pages

- **Symptom**: analytics lists many one-off paths with small, equal counts, often company
  names (`/elanco`, `/qapital`, `/saxobank`). These are scanner probes, not visitors.
- **Cause**: the host rewrites every unknown path to `index.html` with a 200 (a
  `/*  /index.html  200` rule or its equivalent) and the client router has a catch-all
  redirect. Each probe then
  looks like a successful page view.
- **Check**: request a path that cannot exist (`/zz-no-such-page`) and read the status code.
  Anything but 404 is a finding. Look for the rewrite in the host's redirect or rewrite config (a `_redirects` file,
  `vercel.json`, `firebase.json`, a CDN rule, a bucket's error document set to
  `index.html`) and for a `*` route in the client router.

## Fix

- Pre-render every real route, then make the last rule a real 404 (in `_redirects` syntax:
  `/*  /404.html  404`). Hosts serve an existing file before rewrite rules, so pre-rendered
  routes keep working; confirm this for the host in use.
- Ship a static `404.html` with `noindex` and no third party requests, and a `robots.txt`
  that disallows it.
- Verify on the deployed preview, not only locally: the unknown path returns 404 and the real
  routes return 200. The host may 301 to a canonical form first, so follow redirects
  (`curl -sIL`) when checking.

## Optional layer: block known scanner user agents

- An edge function or middleware (Netlify Edge Functions, Cloudflare Workers, Vercel
  Middleware, CloudFront Functions) can return 403 for the user agents of scanning tools (sqlmap,
  nikto, nuclei, nmap, zgrab, masscan, gobuster, wpscan and similar). It only catches
  scanners that announce themselves; one that fakes a browser still arrives, and now gets
  the 404.
- Keep the function in a directory the linter and type checker cover, and point the host's
  config at it. A file outside the tsconfig fails `eslint .`.
- Put its test outside the functions directory when the host treats every file there as a
  function.
- Exclude heavy static files (images, fonts, bundles) from the function's route to save
  invocations.

## Limits to state in the report

- `robots.txt` only stops polite crawlers. Scanners ignore it.
- A user agent list stops only scanners that identify themselves.
- A real web application firewall (WAF) is usually a paid host or CDN feature.
- Never report bot blocking as complete; report the 404 as the fix and the rest as noise
  reduction.
