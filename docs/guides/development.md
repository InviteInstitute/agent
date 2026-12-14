# Development

Follow the [quickstart](../quickstart.md) in a development clone.
Use `git submodule update --init --recursive` if `server/vendor/agent-lm-packages` is empty.

## Make targets

Run `make` for the full list.

| Command | Result |
| --- | --- |
| `make install` | Creates `server/.venv` and installs client dependencies. |
| `make dev` | Starts PostgreSQL, the API on port 8005 and the client on 5173 with reload. |
| `make down` | Stops the development stack. |
| `make test` | Runs pytest and Vitest. |
| `make lint` | Checks Python with Ruff and the client with Prettier. |
| `make format` | Applies formatting and available lint fixes. |
| `make build` | Writes the client to `client/dist`. |

For local Docker installations that require sudo, use `make dev COMPOSE='sudo docker compose'`.

## The tests

Run `make test` with the development database running. The target creates `agent_test` and sets `TEST_DATABASE_URL`.
Use a disposable PostgreSQL 18 database. Never point tests at study data.

To run server tests separately on a development machine, start a local database.

```bash
docker run -d --rm --name agent-test-db -e POSTGRES_PASSWORD=test -e POSTGRES_DB=agent_test \
  -p 127.0.0.1:55432:5432 postgres:18
```

Wait for `docker exec agent-test-db pg_isready -U postgres -d agent_test` to succeed. From the repository root, run the tests and stop the database.

```bash
(cd server && TEST_DATABASE_URL=postgresql://postgres:test@127.0.0.1:55432/agent_test .venv/bin/pytest -q)
npm --prefix client test
docker stop agent-test-db
```

`server/tests/fixtures/` holds session examples. CI also checks formatting, lint, the API image and client build.

## Operator commands

Run these from `server/` in the project environment with the intended database configured.

| Command | Action |
| --- | --- |
| `python -m agent migrate` | Apply pending migrations in `server/migrations/`. The container runs this before startup. |
| `python -m agent load vexcode-vr FILE...` | Import newline-delimited JSON records. |
| `python -m agent sync vexcode-vr` | Read new Hub records. |
| `python -m agent fetch-voice` | Download the tutor's voice model. |

## Deploying

Merge a pull request into `main`. The webhook runs `/usr/local/bin/agent-deploy.sh` as `ubuntu`.
It calls `scripts/deploy.sh`, which requires a clean checkout and fast-forwards it.
Changes confined to `docs/`, `README.md`, `zensical.toml` or `.github/` leave the app running.

For app changes, the script uses the production Compose file, waits for `/healthz` and swaps in the new client.
The previous client stays in `client/dist.prev`.
nginx serves `client/dist` and `avatar/` and forwards `/v1` to `127.0.0.1:8005`.
Install the tutor separately with `avatar/install.sh`. Deploys keep that build.

Use the deploy script on the server. The local Compose override disables Turnstile.

## The docs

Edit `docs/` and list new pages in `zensical.toml`. The [public site](https://docs.inviteai.org/agent/)
checks for changes every two minutes. Design records in `docs/superpowers/` stay outside the site.

```bash
uvx --from zensical==0.1.3 zensical build --strict
uvx --from zensical==0.1.3 zensical serve
```

Preview at <http://localhost:4000>. Check diagrams in the browser as well as the build.

On pushes to `main`, `.github/workflows/docs.yml` calls the shared workflow in
[InviteInstitute/lm-dashboard](https://github.com/InviteInstitute/lm-dashboard).
`.github/docs-bot.toml` limits the code it reads and pages it can edit.

For code changes, the bot sends the diff, code, docs and [writing rules](https://github.com/Maharsh17/claude-config)
to NCSA Lumen. It tries `glm-5.3`, `glm` and `deepseek-v4.1` once each.
A strict build checks the result before `github-actions[bot]` commits edits. A docs-only push skips the model call.

To test locally, set `LUMEN_API_KEY` privately. Run `python ../lm-dashboard/scripts/docs_sync.py --style ../claude-config`
from the repository root and review `git diff`.
