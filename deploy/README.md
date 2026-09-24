# Deployment

The server already runs nginx from the distribution package, with vhosts in `sites-available` and
certificates issued by `certbot --nginx` (renewed by certbot's own systemd timer, which reloads
nginx itself). This deployment plugs into that: the site is a container bound to a loopback port,
and the existing host nginx proxies the public name to it. Nothing here touches TLS.

```
push to master -> Actions: lint, format, docker build (build = typecheck + prerender) -> GHCR
                                                                                          |
                                ssh: SITE_TAG=<sha> docker compose up -d site  <-----------+

reader -> host nginx (:443, certbot certs) -> 127.0.0.1:8090 -> site container (nginx)
```

`SITE_ORIGIN` is a **build** argument: the prerenderer writes absolute URLs into every page, so an
image belongs to the domain it was built for. Staging would need its own build, not a runtime flag.

## Files

| File                           | Where it belongs                      | Notes                                              |
| ------------------------------ | ------------------------------------- | -------------------------------------------------- |
| `compose.yaml`                 | server, `/srv/bullethero/`            | copied by hand; the deploy job never rewrites it   |
| `nginx/bullethero.space`       | server, `/etc/nginx/sites-available/` | pre-certbot form; certbot edits the installed copy |
| `.github/workflows/deploy.yml` | this repo                             | build and deploy                                   |

## One-time server setup

### 1. Registry access

The repository is private, so the GHCR package is private too and the server must authenticate.
Create a **classic** personal access token with the single scope `read:packages`, then, as the user
the deploy job logs in as:

```bash
echo <token> | docker login ghcr.io -u vertoker --password-stdin
```

The credential lands in `~/.docker/config.json` — base64, not encrypted; keep it at mode 600. The
token can read packages and nothing else.

Alternative worth considering: make the _package_ public while the repository stays private (GHCR
package settings). The site holds no secrets, and it removes this token from the picture.

### 2. The stack

```bash
mkdir -p /srv/bullethero/files
# copy deploy/compose.yaml there
cd /srv/bullethero
docker compose up -d
curl -I http://127.0.0.1:8090/en/          # 200, straight from the container
```

Port 8090 is deliberately not 8081: the old site keeps serving on its port until the cutover.

### 3. Host vhost

Install `nginx/bullethero.space` as `/etc/nginx/sites-available/bullethero.space` (the old site's
vhost of the same name is what it replaces), keep the symlink in `sites-enabled`, then:

```bash
nginx -t && systemctl reload nginx
```

The `www.bullethero.space` and `bullethero.ru` vhosts already redirect to the apex and need no
change.

### 4. Certificates

Already handled by the existing setup — the certificate covers `bullethero.space` and
`www.bullethero.space`, and `certbot.timer` renews it. Confirm rather than reissue:

```bash
systemctl list-timers certbot.timer
certbot certificates
certbot renew --dry-run
```

If the vhost was replaced and lost its `listen 443` block, re-run the issuance command from the old
repo's `_certbot.sh` — certbot will edit the new vhost the same way:

```bash
certbot --nginx -d bullethero.space -d www.bullethero.space
```

A `--post-hook` that restarts the site container is **not** needed: the certificate belongs to the
host nginx, and the container never reads it.

## GitHub secrets

| Secret               | Value                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------- |
| `DEPLOY_HOST`        | `bullethero.space`                                                                      |
| `DEPLOY_USER`        | the existing account the job logs in as                                                 |
| `DEPLOY_KEY`         | private half of an ed25519 key whose public half is in that account's `authorized_keys` |
| `DEPLOY_KNOWN_HOSTS` | output of `ssh-keyscan -t ed25519 bullethero.space`                                     |

Generate the key locally, not on the server:

```bash
ssh-keygen -t ed25519 -f bullethero_deploy -C 'github-actions'
```

All four are required; the deploy step fails by name if one is missing rather than running `ssh` with
an empty destination.

`DEPLOY_KNOWN_HOSTS` is what makes the job refuse an impostor host — do not replace it with
`StrictHostKeyChecking=accept-new`.

## Routine deploy

Push to `master`. The job lints, format-checks, builds, pushes `:<sha>` and `:latest`, then runs
`docker compose up -d --pull always site` on the server. The container is replaced in about a second,
during which the host nginx answers 502 — acceptable for a static site; a reader who reloads sees the
new page.

## Publishing a game build

Builds are not part of the image. The container mounts `/srv/bullethero/files` read-only at
`/srv/files`, and its nginx serves that folder at `/files/` as attachments, revalidated on every
request. The names are stable — the download page links to them — so a release is a copy, with no
site deploy:

```bash
cp BulletHero.exe /srv/bullethero/files/bullet-hero-windows.exe
cp BulletHero.apk /srv/bullethero/files/bullet-hero-android.apk
curl -I https://bullethero.space/files/bullet-hero-android.apk   # 200, application/vnd.android.package-archive
```

Copy to a temporary name and `mv` into place if a download may be running during the upload: `mv`
within one filesystem is atomic, `cp` over the live file is not.

## Rollback

```bash
cd /srv/bullethero
SITE_TAG=<previous sha> docker compose up -d site
```

Tags are git shas, so the tag _is_ the commit. The GHCR package page lists what is available.

## Health checks

```bash
docker compose ps                                       # health column reads healthy
curl -I https://bullethero.space/notes/cookie-policy          # 302 to a language prefix
curl -I https://bullethero.space/en/does-not-exist      # 404, not 200
echo | openssl s_client -connect bullethero.space:443 2>/dev/null | openssl x509 -noout -dates
```

Nothing on the server needs backing up: the site is reproducible from git, and the certificates are
certbot's to reissue.

## Cutover from the old site

1. Bring the new container up on 8090 and check it over the loopback (step 2) while the old site
   still serves the domain.
2. Replace the `bullethero.space` vhost, `nginx -t`, reload.
3. Verify over HTTPS: the language redirect, a 404, and `view-source` showing real prose rather than
   an empty shell.
4. Stop and remove the old container.
5. Old URLs that search engines indexed need `return 301` rules in the host vhost, or their ranking
   is lost. The old site served `/`, `/privacy-policy` and `/404.html`; `/privacy-policy` now lives at
   `/en/notes/privacy-policy`.
