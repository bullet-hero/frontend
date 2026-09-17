# Deployment

One server, one domain (`bullethero.space`), two containers: `caddy` terminates TLS and proxies to
`site`, the nginx image built from this repository. GitHub Actions builds the image and tells the
server which tag to run; the server never holds sources or a toolchain.

```
push to master -> Actions: lint, format, docker build (build = typecheck + prerender) -> GHCR
                                                                                          |
                               ssh: SITE_TAG=<sha> docker compose up -d site  <------------+
```

`SITE_ORIGIN` is a **build** argument: the prerenderer writes absolute URLs into every page, so an
image belongs to the domain it was built for. Staging needs its own build, not a runtime flag.

## Files

| File                           | Where it lives             | Notes                                            |
| ------------------------------ | -------------------------- | ------------------------------------------------ |
| `compose.yaml`                 | server, `/srv/bullethero/` | copied by hand; the deploy job never rewrites it |
| `Caddyfile`                    | server, `/srv/bullethero/` | same                                             |
| `.github/workflows/deploy.yml` | this repo                  | build and deploy                                 |

## One-time server setup

Everything below runs as root unless stated otherwise.

### 1. DNS

`A` (and `AAAA` if the server has IPv6) for `bullethero.space` and `www.bullethero.space` pointing at
the server. Certificates are issued over HTTP/TLS-ALPN, so DNS must resolve **before** Caddy starts,
or the first issue attempt fails and backs off.

### 2. Docker from the official repository

Distribution packages still ship compose v1. Follow docs.docker.com/engine/install for the distro,
then confirm `docker compose version` reports v2.

Cap the logs so a long-running container cannot fill the disk — `/etc/docker/daemon.json`:

```json
{ "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "3" } }
```

`systemctl restart docker` afterwards.

### 3. Firewall and updates

```bash
ufw allow 22,80,443/tcp && ufw allow 443/udp && ufw enable
apt install unattended-upgrades
```

### 4. Deploy user

```bash
adduser --disabled-password --gecos '' deploy
usermod -aG docker deploy
install -d -o deploy -g deploy -m 755 /srv/bullethero
```

Membership in `docker` is equivalent to root. This account exists only for this deployment, and its
key lives only in GitHub Secrets.

Generate the key **locally**, not on the server:

```bash
ssh-keygen -t ed25519 -f bullethero_deploy -C 'github-actions'
```

Append `bullethero_deploy.pub` to `/home/deploy/.ssh/authorized_keys` (mode 600, owned by `deploy`).
Keep the private half for the `DEPLOY_KEY` secret and delete your local copy afterwards.

### 5. Registry access

The repository is private, so the GHCR package is private too and the server must authenticate.
Create a **classic** personal access token with the single scope `read:packages`, then, as `deploy`:

```bash
echo <token> | docker login ghcr.io -u vertoker --password-stdin
```

The credential is written to `/home/deploy/.docker/config.json` — base64, not encrypted; keep the
file at mode 600. The token has read access to packages only, nothing else.

Alternative: make the _package_ public while the repository stays private (GHCR package settings).
The site contains no secrets, and it removes this token from the picture entirely.

### 6. Start the stack

Copy `compose.yaml` and `Caddyfile` into `/srv/bullethero/`, then as `deploy`:

```bash
cd /srv/bullethero
docker compose up -d
docker compose logs -f caddy      # watch the certificate being issued
```

A successful issue logs `certificate obtained successfully`. From here Caddy renews on its own at
roughly two thirds of each certificate's lifetime.

## GitHub secrets

| Secret               | Value                                               |
| -------------------- | --------------------------------------------------- |
| `DEPLOY_HOST`        | `bullethero.space`                                  |
| `DEPLOY_USER`        | `deploy`                                            |
| `DEPLOY_KEY`         | private half of the key from step 4                 |
| `DEPLOY_KNOWN_HOSTS` | output of `ssh-keyscan -t ed25519 bullethero.space` |

`DEPLOY_KNOWN_HOSTS` is what makes the deploy step refuse an impostor host; do not replace it with
`StrictHostKeyChecking=accept-new`.

## Routine deploy

Push to `master`. The job lints, formats-checks, builds, pushes `:<sha>` and `:latest`, then runs
`docker compose up -d --pull always site` on the server. Caddy holds requests for up to 5s while the
container is replaced, so the swap is not visible to a reader.

## Rollback

```bash
cd /srv/bullethero
SITE_TAG=<previous sha> docker compose up -d site
```

Tags are git shas, so the tag _is_ the commit. The GHCR package page lists what is available.

## Health and backup

```bash
docker compose ps                 # health column must read healthy
curl -I https://bullethero.space/notes/welcome        # 302 to a language prefix
echo | openssl s_client -connect bullethero.space:443 2>/dev/null | openssl x509 -noout -dates
```

The only state on the server is the `caddy_data` volume (ACME account and certificates). Everything
else is reproducible from git:

```bash
docker run --rm -v bullethero_caddy_data:/data -v $PWD:/out alpine \
  tar czf /out/caddy_data.tar.gz -C /data .
```

## Cutover from the old site

1. Keep the old site serving 80/443. Bring the new stack up with a temporary `ports: ['8080:80']` on
   `site` and `caddy` not started.
2. Check it by IP: `curl --resolve bullethero.space:8080:<ip> http://bullethero.space:8080/en/`, plus
   the language redirect and a 404.
3. Stop the old site, start `caddy`, remove the temporary port.
4. Old URLs that search engines already indexed need `redir` rules in the `Caddyfile`, or their
   ranking is lost.
