# Deployment

The site is a container bound to a loopback port. The host runs nginx from the distribution package,
terminates TLS with certbot certificates and proxies the public name to that port. The server holds
neither sources nor a toolchain: CI builds the image, the server only pulls it.

```
push to master -> Actions: lint, format, docker build (build = typecheck + prerender) -> GHCR
                                                                                          |
                          ssh deploy@: SITE_TAG=<sha> docker compose up -d site  <--------+

reader -> host nginx (:443, certbot certs) -> 127.0.0.1:8090 -> site container (nginx)
```

`SITE_ORIGIN` is a **build** argument: the prerenderer writes absolute URLs into every page, so an
image belongs to the domain it was built for. Staging would need its own build, not a runtime flag.

## Files

| File                                                                                          | Where it belongs                      | Notes                                            |
| --------------------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------ |
| `compose.yaml`                                                                                | server, `/srv/bullethero/`            | copied by hand; the deploy job never rewrites it |
| [Vertoker nginx templates](https://github.com/vertoker/vertoker.net/tree/master/deploy/nginx) | server, `/etc/nginx/sites-available/` | project subdomains and temporary redirects       |
| `.github/workflows/deploy.yml`                                                                | this repo                             | build and deploy                                 |

## Server

- **Account.** The job logs in as `deploy`, a key-only account in the `docker` group and nothing
  else — no sudo. Membership in `docker` is root-equivalent, so `DEPLOY_KEY` is guarded like a root
  key.
- **Port.** The container listens on `127.0.0.1:8090` only; nothing reaches it around the host
  nginx. Other sites on the same host take their own loopback ports.
- **Certificates** for the three new addresses use the shared Certbot webroot in the Vertoker server configuration.
  `certbot --nginx` (the installer) is not used for these names: it rewrites server blocks, and a
  certbot-edited leftover is how the old `www` vhost ended up looping `https://bullethero.space/`
  onto itself. Renewal is `certbot.timer`, which renews every certificate in
  `/etc/letsencrypt/renewal/` regardless of how many sites the host serves; a `deploy` hook reloads
  nginx after a real renewal. The container never reads the certificates, so it needs no restart.
- **One owner per name.** Every server name appears in exactly one enabled vhost. A duplicate is
  logged by `nginx -t` as `conflicting server name ... ignored` and silently serves whichever block
  came first.

## Registry access

The repository is private, so the GHCR package is private and the server authenticates. The token is
a **classic** personal access token with the single scope `read:packages`, stored by `docker login`
in `deploy`'s `~/.docker/config.json` (base64, not encrypted; mode 600).

- A fine-grained `github_pat_` token does not work with GHCR, whatever it is granted.
- A token with `repo` but without `read:packages` logs in successfully and is then `denied` on pull:
  `docker login` checks the credential, not the scope.
- The org must allow classic tokens (org settings → Personal access tokens → Tokens (classic)).
- When the token expires, deploys fail with `denied`; log in again with a new one.

Alternative: make the _package_ public while the repository stays private. The site holds no
secrets, and it removes the token from the picture.

## GitHub secrets

| Secret               | Value                                                                               |
| -------------------- | ----------------------------------------------------------------------------------- |
| `DEPLOY_HOST`        | `vertoker.net`                                                                      |
| `DEPLOY_USER`        | `deploy`                                                                            |
| `DEPLOY_KEY`         | private half of an ed25519 key whose public half is in `deploy`'s `authorized_keys` |
| `DEPLOY_KNOWN_HOSTS` | `vertoker.net <type> <key>` built from the server's `ssh_host_ed25519_key.pub`      |

Two different key pairs are involved. `DEPLOY_KEY` proves the job to the server; `DEPLOY_KNOWN_HOSTS`
proves the server to the job and is what makes the job refuse an impostor host — do not replace it
with `StrictHostKeyChecking=accept-new`.

- The deploy key has **no passphrase**: nothing in CI can type one.
- The known_hosts line is read from the server itself. `ssh-keyscan` from Windows' bundled OpenSSH
  fails against a current server (`unsupported KEX method`) and yields an empty secret.

All four are required; the deploy step fails by name if one is missing rather than running `ssh` with
an empty destination.

## Troubleshooting

| Symptom                                          | Cause                                                                       |
| ------------------------------------------------ | --------------------------------------------------------------------------- |
| Deploy: `Host key verification failed`           | `DEPLOY_KNOWN_HOSTS` empty or wrong; rebuild it on the server               |
| Deploy: `Permission denied (publickey)`          | key mismatch, passphrase on the key, or `DEPLOY_USER` wrong                 |
| sshd log: `bad ownership or modes for directory` | `/home/deploy/.ssh` not owned by `deploy` or not 700                        |
| Deploy: `Error response from daemon: denied`     | registry access, see above                                                  |
| Browser: `ERR_TOO_MANY_REDIRECTS`                | an old vhost claims a name and redirects it onto itself; one owner per name |
| `502` from the host, container `Restarting`      | container nginx fails to start; `docker logs bullethero-site`               |

`sshd` logs rejected keys only at `LogLevel VERBOSE` (a drop-in in `/etc/ssh/sshd_config.d/`,
removed once done); `journalctl -u ssh -f` on the server while re-running the job shows the reason.

## Routine deploy

Push to `master`. The job lints, format-checks, builds, pushes `:<image-tag>` and `:latest`, then runs
`docker compose up -d --pull always site` on the server. The container is replaced in about a second,
during which the host nginx answers 502 — acceptable for a static site; a reader who reloads sees the
new page.

Content deploys itself: a push to [bullet-hero/docs](https://github.com/bullet-hero/docs) `master`
sends a `docs-updated` dispatch here (its `deploy-site.yml`, secret `FRONTEND_DISPATCH_TOKEN` — a
fine-grained token on this repo only, Contents: read and write). Every deploy, whatever triggered it,
builds the head of docs `master`, so a code push never rolls content back to the pinned pointer.

## Publishing a game build

Builds never touch this server. Every public build is a release of
[bullet-hero/releases](https://github.com/bullet-hero/releases), and the download page links
to `releases/latest/download/<asset>`, so a new release needs no site deploy as long as the asset
names stay `bullet-hero-windows.exe`, `bullet-hero-windows.zip` and `bullet-hero-android.apk`.

## Rollback

```bash
sudo /usr/local/sbin/site-deploy bullethero <previous-image-tag>
```

Find the prior image tag in the Actions log. Each run records the frontend and docs commits and derives a unique 40-character tag from those commits and the run identity.

## Health checks

```bash
docker compose ps                                          # health column reads healthy
curl -I https://bullethero.vertoker.net/notes/cookie-policy # 200, language negotiation
curl -I https://bullethero.vertoker.net/en/does-not-exist         # 404, not 200
curl -I https://bullethero.vertoker.ru/                     # 301 to https://bullethero.vertoker.net/ru/
sudo certbot renew --dry-run                               # every certificate on the host renews
```

Nothing on the server needs backing up: the site is reproducible from git, and the certificates are
certbot's to reissue.

Old URLs that search engines indexed keep a `return 301` in the host vhost, or their ranking is lost.
The old site served `/`, `/privacy-policy` and `/404.html`; `/privacy-policy` now lives at
`/en/notes/privacy-policy`.
