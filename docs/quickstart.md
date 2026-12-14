# Quickstart

Run the Agent on a development machine with Docker Compose, [uv](https://docs.astral.sh/uv/), Node 24 and an approved OpenAI-compatible endpoint.
Use the sample session below. Leave live log credentials blank and check-ins off.

## Start it

```bash
git clone --recurse-submodules https://github.com/InviteInstitute/agent
cd agent
cp .env.example .env
```

Set `POSTGRES_PASSWORD`, `OPENAI_BASE_URL`, `OPENAI_API_KEY` and `NAVIGATOR_MODEL` in `.env`.
Keep `ENVIRONMENTS=vexcode-vr` for the sample. Never commit the file.

For local [Ollama](https://ollama.com), use a model you have pulled.
The API container must be able to reach the host service through `host.docker.internal`.
A service bound only to the host's loopback address may be unreachable from Docker on Linux.

```bash
OPENAI_BASE_URL=http://host.docker.internal:11434/v1
OPENAI_API_KEY=ollama
NAVIGATOR_MODEL=qwen3:8b
```

```bash
make install
make dev
```

The development override starts PostgreSQL on port 5435, the API on 8005 and the client on 5173.
It enables reload and disables Turnstile. Keep this setup local.

## Ask about a sample session

From the repository root in a second terminal, load the test fixture into the development database.

```bash
docker compose cp server/tests/fixtures/vexcode_vr/01_error_flagging_a.ndjson api:/tmp/sample.ndjson
docker compose exec -T api python -m agent load vexcode-vr /tmp/sample.ndjson
curl -fsS http://127.0.0.1:8005/v1/vexcode-vr/students/fixture_01_1/turns \
  -H 'Content-Type: application/json' \
  -d '{"message":"Why does my robot not move?"}'
```

Check the response for a reply, question type and feedback classes.
Open <http://localhost:5173>, enter `fixture_01_1` and select **Start chat**. The same exchange should appear.

## Next

Use `make down` to stop the stack. See [development](guides/development.md) for tests and
[configuration](guides/configuration.md) for server settings.
