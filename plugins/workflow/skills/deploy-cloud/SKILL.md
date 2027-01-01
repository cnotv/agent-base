---
name: deploy-cloud
description: >-
  Use when a repository must be deployed to the owner's Hetzner server behind its existing
  reverse proxy, or its deployment or pull request previews changed: "deploy this to the server",
  "add a cloud deployment", "ship it to Hetzner", "add a deploy workflow", "add previews", "back
  up the SQLite database". Calls the shared workflows of cnotv/gateway, adds the cloud compose
  file, the health check and the nightly SQLite backup, then lists what the owner must do by hand.
---

# Deploying to the Hetzner server

Every repository deploys the same way, through the shared workflows of
[cnotv/gateway](https://github.com/cnotv/gateway). GitHub builds the image and keeps it in its
registry, the server pulls it, the site is checked from outside, and the previous version comes
back when that fails. The reverse proxy already running there serves the domain over HTTPS.

**Never write a deploy, preview, audit or Lighthouse workflow in the repository itself.** Call
gateway's. When gateway cannot do something the app needs, change gateway, so every project gets
it. Its README is the reference for the inputs; read it before you start, because it can be newer
than this skill:

```sh
gh api repos/cnotv/gateway/readme -H 'Accept: application/vnd.github.raw'
```

Read **Deploy** under the repository's Project facts first. It gives the app name, the port
the app listens on in the container, the health route, the data directory and the SQLite file.
If a value is missing from Project facts and from the ticket, write a clearly marked
placeholder (`TODO_SET_ME`) and list it in the pull request. Never invent a host name, a
port the owner did not give, a domain, a secret or a key.

## What is already on the server

Do not install or change any of it:

- Docker with the compose plugin.
- A reverse proxy with a certificate per domain. It forwards a domain to a port on the host
  and passes the `Host` header through unchanged. Ports 80 and 443 belong to it; a deployment
  never publishes either.
- An SSH user who can run `docker`.

## 1. The Dockerfile

Use the repository's own. It must build in GitHub Actions from a clean checkout, run as a non-root user, and keep data outside the image: `mkdir -p <data directory> &&
chown <uid>:<gid> <data directory>` so a new named volume inherits that owner. If the image
has no `curl`, the health check below uses `node` instead.

## 2. `docker-compose.cloud.yml`

```yaml
# The cloud deployment. HTTPS for <APP>_DOMAIN comes from the reverse proxy already running on
# the server, which forwards the domain to the port published here. Every setting comes from
# .env, which the deploy workflow writes.
# The project name fixes the data volume's name: Compose derives the volume from it, so a
# renamed folder or project would start an empty database.
name: <app>
services:
  app:
    # The server pulls the image that the deploy built. `build` is for CI, which tests this file.
    build: .
    image: ghcr.io/<owner>/<repository>:${IMAGE_TAG:-latest}
    env_file: .env
    environment:
      NODE_ENV: production
    # A private address only: the proxy reaches it, the internet does not.
    ports:
      - "${<APP>_PUBLISH_ADDRESS:-127.0.0.1}:${<APP>_PUBLISH_PORT:?set <APP>_PUBLISH_PORT in .env}:<container port>"
    volumes:
      - app-data:/<data directory>
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:<container port>/<health route>').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
      interval: 10s
      timeout: 5s
      start_period: 20s
      retries: 3
    restart: unless-stopped

volumes:
  app-data:
```

Rules this file keeps:

- **One published port, on a private address.** `127.0.0.1` when the proxy runs on the host
  itself. A proxy running in Docker cannot see the host's `127.0.0.1`, so then the owner sets
  `<APP>_PUBLISH_ADDRESS` to the Docker bridge address (usually `172.17.0.1`, from
  `ip -4 addr show docker0`) and the proxy forwards to it. Either way the port is not reachable
  from the internet.
- **A port nothing else uses.** Each app on the server needs its own. The port is a repository
  variable, not a guess: ask for it, or leave the placeholder (`ss -tlnp` on the server shows
  what is taken).
- **The tag comes from the deploy.** `${IMAGE_TAG:-latest}` is what lets it go back to an earlier
  version; gateway refuses a compose file without it.
- **Data in a named volume**, never in the app's folder on the server.
- **Healthcheck**, so `--wait` can tell a started container from a working one. Use the app's
  health route; if the app has none, adding a route that answers 200 is part of this change.
- No `ports` entry for a database and no `network_mode: host`.

## 3. The workflows

Copy gateway's [`examples/`](https://github.com/cnotv/gateway/tree/main/examples), `test.yml`,
`preview.yml` and `deploy.yml`, into `.github/workflows/`. They replace the repository's own deploy,
Docker build, audit and Lighthouse workflows. Keep the checks only this project has as jobs of their
own beside them. Then change:

- **`test.yml`**: the commands from the repository's **Checks** list. Leave `pnpm-version` out when
  `package.json` has a `packageManager` field. When the rules of `main` wait for a check by name,
  keep a job with that name that depends on gateway's.
- **`preview.yml`**: the container port, and `domain: preview.cnotv.xyz`. A preview is public and
  runs the code of the pull request, so an app that lets a visitor save files or needs a sign-in
  gets a `Dockerfile.preview` with a demo on sample data, named in `dockerfile`. Test values only in
  `settings`, never a live one.
- **`deploy.yml`**: `compose-file: docker-compose.cloud.yml`, `preview-domain: preview.cnotv.xyz`,
  `url: https://${{ vars.<APP>_DOMAIN }}/<health route>`, and `vars.<APP>_DOMAIN != ''` added to the
  `if` of the deploy job, so it is skipped until the owner has finished section 5.
- **The app's settings** go in the `env-file` secret of the deploy, one per line, from the
  repository's variables and secrets. gateway leaves out a line without a value, so the app's own
  default counts:

  ```yaml
      env-file: |
        <APP>_DOMAIN='${{ vars.<APP>_DOMAIN }}'
        <APP>_PUBLISH_ADDRESS='${{ vars.<APP>_PUBLISH_ADDRESS }}'
        <APP>_PUBLISH_PORT='${{ vars.<APP>_PUBLISH_PORT }}'
        <APP>_API_KEY='${{ secrets.<APP>_API_KEY }}'
  ```

- **A second image**, for an app with a server of its own next to the site: `server-dockerfile`.

Everything in the log of a public repository is public. No step prints a setting, an address or
Docker's output.

## 4. SQLite backup

Only when the app keeps its data in SQLite (Project facts says which file). Add this service
and a second volume to `docker-compose.cloud.yml`. A nightly `sqlite3 .backup` takes a
consistent copy while the app keeps writing; copying the `.db` file with `cp` does not.

```yaml
  backup:
    image: alpine:3.20
    depends_on:
      app:
        condition: service_healthy
    volumes:
      # Read and write: SQLite in WAL mode needs to open the -shm file even to read.
      - app-data:/<data directory>
      - app-backups:/backups
    restart: unless-stopped
    entrypoint: ["/bin/sh", "-c"]
    command:
      - |
        set -eu
        apk add --no-cache sqlite
        while true; do
          now=$$(( $$(date +%s) % 86400 ))
          pause=$$(( (10800 - now + 86400) % 86400 ))
          [ "$$pause" -eq 0 ] && pause=86400
          sleep "$$pause"
          file="/backups/<db file>.$$(date +%F)"
          sqlite3 "/<data directory>/<db file>" ".backup '$$file'"
          [ "$$(sqlite3 "$$file" 'PRAGMA integrity_check;')" = "ok" ] || { echo "backup failed its integrity check: $$file" >&2; rm -f "$$file"; exit 1; }
          find /backups -name '<db file>.*' -mtime +14 -delete
        done

volumes:
  app-data:
  app-backups:
```

It runs at 03:00 UTC, keeps 14 days, and exits (so `restart: unless-stopped` restarts it and
`docker compose ps` shows it) when a backup fails its integrity check. Keep the retention and
the hour as they are unless the ticket says otherwise.

A backup in a second volume on the same server protects against a corrupted or deleted
database, not against losing the server. Say so in the pull request and list an off-server
copy under the owner's steps; do not build one unasked.

Restore, for the README:

```sh
cd <the app's folder on the server>
docker compose --file docker-compose.cloud.yml stop app
docker compose --file docker-compose.cloud.yml run --rm --no-deps --entrypoint sh backup -c '
  cp /backups/<db file>.<date> /<data directory>/<db file> &&
  rm -f /<data directory>/<db file>-wal /<data directory>/<db file>-shm &&
  chown "$(stat -c %u:%g /<data directory>)" /<data directory>/<db file>'
docker compose --file docker-compose.cloud.yml start app
```

Check it once against a real backup before calling the section done (see the checks below);
a backup nobody has restored is a guess.

## 5. What the owner does by hand

You cannot do these and must not try: they touch the server, DNS and repository settings. Put
them in the README's "Deploy to the cloud" section and in the pull request, in this order, with
every value either given by the owner or left as a placeholder.

1. **Pick a free port** on the server (`ss -tlnp`) and say which, or ask for it.
2. **DNS**: an `A` record for the domain pointing at the server.
3. **The proxy entry**: the domain forwards to `<publish address>:<port>`, with a certificate
   and the `Host` header passed through. If the proxy runs in Docker, set
   `<APP>_PUBLISH_ADDRESS` to the bridge address (see the compose rules above).
4. **Server and preview secrets**: one command sets them in every project, and never under any other
   name, because gateway's checks fail on one. Name the repository after the server when it is new:
   `bash <(curl -fsSL https://raw.githubusercontent.com/cnotv/gateway/main/scripts/secrets.sh) <user>@<server> <repository>`.
   The app's own secrets are added by hand in Settings, Secrets and variables, Actions.
5. **Repository variables**: `<APP>_PUBLISH_PORT`, optionally `<APP>_PUBLISH_ADDRESS`,
   and last of all `<APP>_DOMAIN`, because setting it is what switches the
   job on. Set before the DNS and the proxy exist, the first deploy fails its check of the site.
6. **An off-server copy of the backups**, if the app has the backup service.

## Checks before it is done

Run what the repository's **Checks** list says, then:

- `docker compose --file docker-compose.cloud.yml config` with a throwaway `.env` holding
  dummy values: the file parses and every `${...}` resolves.
- `actionlint` on the workflow when it is installed; otherwise parse it as YAML.
- `docker build .` from a clean checkout, and the same for `Dockerfile.preview` when there is one.
- With a backup service: run the backup loop body once by hand against a copy of a SQLite
  file, open the result with `sqlite3 <file> 'PRAGMA integrity_check;'`, and run the restore
  commands against it.
- gateway's check of the secret names passes, and `grep -rn "appleboy\|scp " .github` finds nothing:
  only gateway reaches the server.
- The pull request got its preview link, and the page behind it works.

Then report, in the pull request, which of the owner's steps are still open. Do not claim the
deployment works: nothing here has run on the server until the owner has finished them.
