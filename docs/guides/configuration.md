# Configuration

Copy `.env.example` to `.env` for [local development](../quickstart.md). Keep secrets out of Git.
`server/agent/config.py` reads environment variables. Compose supplies `DATABASE_URL` for the Agent database.

On the INVITE server, `/etc/lumen.env` supplies `OPENAI_API_KEY`.
`/etc/agent/zany.env` supplies `ZANY_LOG_DSN` and `AGENT_STUDY_SECRET` for INVITE's fork of ATLAS.

## The site

| Variable | Default | Use |
| --- | --- | --- |
| `ENVIRONMENTS` | `vexcode-vr` | Comma-separated [environment IDs](../concepts/environments.md). Add `zany` or `zany-study` as needed. Unknown IDs stop startup. |
| `POSTGRES_PASSWORD` | Required | Password for the Agent database |
| `API_PORT` | `8005` | API port on `127.0.0.1` |
| `DB_DATA` | Named volume | PostgreSQL data directory. Production uses `/data/agent/postgres`. |

## The LLM

| Variable | Default | Use |
| --- | --- | --- |
| `OPENAI_BASE_URL` | Set in `.env` | OpenAI-compatible service. INVITE uses `https://lumen.ncsa.illinois.edu/v1`. |
| `OPENAI_API_KEY` | Required for model calls | Service key |
| `NAVIGATOR_MODEL` | `qwen3.8-27b` | Student reply model |
| `LLM_TIMEOUT_S` | `30` | Timeout per call in seconds |

## The log sources

| Variable | Default | Use |
| --- | --- | --- |
| `INVITE_HUB_BASE_URL` | `https://inviteinstitutehub.org` | VEXcode VR logs |
| `INVITE_HUB_TOKEN` | Unset | Hub token |
| `INVITE_HUB_USERNAME` and `INVITE_HUB_PASSWORD` | Unset | Obtain a token when none was supplied. |
| `ZANY_LOG_DSN` | Unset | Read-only connection to program logs in INVITE's ATLAS |
| `AGENT_STUDY_SECRET` | Unset | Verify [study tickets](../concepts/atlas-study.md). No ticket works without it. |
| `STUDENT_RECENCY_HOURS` | `24` | First bulk import window and student activity window for check-ins |

## Check-ins

| Variable | Default | Use |
| --- | --- | --- |
| `CHECKINS_ENABLED` | `false` | Start [automatic messages](../concepts/check-ins.md) to students. |
| `TRIGGER_DISABLED` | Unset | Detect and store these types without messaging, for example `inactive,explorer`. |
| `CHECKIN_INTERVAL_S` | `5` | Seconds between active passes |
| `CHECKIN_IDLE_MAX_S` | `30` | Maximum quiet interval in seconds |

## The tutor's voice

Install the Unity build as described in `avatar/README.md` to show the 3D tutor.
Students can hide or mute it.

| Variable | Default | Use |
| --- | --- | --- |
| `TTS_VOICE` | `af_heart` | Choose `af_heart`, `am_puck`, `bf_isabella` or `bm_fable`. |
| `TTS_SPEED` | `1.0` | Speaking speed |
| `TRANSCRIBE_MODEL` | Unset | Speech-to-text model such as `granite-speech-4.1-2b-plus`. Leave blank to disable the microphone. |

## The gate and the budgets

| Variable | Default | Use |
| --- | --- | --- |
| `TURNSTILE_SECRET` | Unset | Cloudflare verification secret |
| `SESSION_SECRET` | Required with Turnstile | Sign the browser cookie with a long random value. |
| `TURNSTILE` | `on` | The local Compose override sets `off`. Keep the gate on in production. |
| `LLM_SESSION_TOKEN_LIMIT` | `150000` | Token allowance per session |
| `LLM_DAILY_TOKEN_LIMIT` | `3000000` | Rolling 24-hour site allowance, including check-ins |
| `VITE_TURNSTILE_SITE_KEY` | INVITE site key | Public widget key read at client build time |
