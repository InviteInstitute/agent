# Architecture

[agent.inviteai.org](https://agent.inviteai.org/) serves a React page through nginx.
The page embeds a coding space and calls a FastAPI server. The Agent has its own PostgreSQL database.
It reads ZANY program events from INVITE's fork of ATLAS.

```mermaid
flowchart TB
    accTitle: Agent services
    accDescr: The browser calls the API. The API reads the Hub or the study log, stores events and chat in PostgreSQL and calls the model.
    web["Chat and tutor"] -->|/v1| api["Agent API"]
    source[("Hub or ZANY<br/>program logs")] -->|Read only| api
    api <--> db[("Agent database")]
    api <--> llm["Language model"]
```

## The parts

| Path | Responsibility |
| --- | --- |
| `server/agent/app.py` and `api.py` | Startup, health checks and [API routes](../reference/api.md) |
| `server/agent/environments/` | [Coding spaces](environments.md), student keys, log readers and playgrounds |
| `server/agent/situation.py` | Measures from the current playground |
| `server/agent/pedagogy.py` and `feedback.py` | Feedback rules, question types and [replies](how-a-reply-is-made.md) |
| `server/agent/checkins.py` | [Automatic check-ins](check-ins.md) |
| `server/agent/speech.py` | Spoken questions and replies |
| `server/agent/study.py` and `gate.py` | Study tickets, Turnstile and token limits |
| `server/vendor/agent-lm-packages` | Shared learner-model engine, pinned as a Git submodule |
| `server/migrations/` | Database changes applied at container startup |
| `client/` and `avatar/` | React page and Unity tutor |

## What runs in the background

At startup, the API validates `ENVIRONMENTS` and warms up the tutor's voice.
A watcher for each enabled ZANY environment listens for deletions and checks hourly for missed notices.
The check-in thread runs only when enabled.

## What the Agent keeps

The database identifies a student by `(environment, student_key)`.

| Table | Contents |
| --- | --- |
| `events` | Deduplicated copies of program events |
| `ingest_cursors` | Resume point for each source |
| `messages` | Questions, replies and check-ins. Generated replies include the situation, prompt, model, settings and token use. |
| `ratings` | Thumbs and optional notes |
| `triggers` | Detected behaviors and links to any check-in |
| `llm_usage` | Model usage for token limits |
| `agent_settings` | Settings for a student's check-ins |
| `schema_migrations` | Applied migrations |

The `chat` field separates student and research turns. Both histories include automatic check-ins.
The Agent never reads Notebook entries. See [study deletion](atlas-study.md#deleting-a-student).

## The gate

Turnstile checks the browser and sets a signed cookie for 12 hours.
A valid study ticket can also pass the gate. The standalone form identifies a student by the supplied codes.
The research view uses the same browser check. It grants no role in INVITE's ATLAS.

By default, requests can spend 150,000 tokens per browser session and 3,000,000 across the site in 24 hours.
Check-ins count toward the site total. See [gate and budget settings](../guides/configuration.md#the-gate-and-the-budgets).
