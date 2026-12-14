# API reference

FastAPI routes live in `server/agent/api.py` and `server/agent/app.py`.
With [Turnstile](../concepts/architecture.md#the-gate) enabled, `/v1` requires a verified cookie or valid study ticket except on the verification route.
A failed browser check returns 403 with `{"error":"turnstile_required"}`.

Student routes start with `/v1/{environment}/students/{student_id}`.
Add `?class_code=…` for ZANY. For `zany-study`, the code and ID must match the
[study ticket](../concepts/atlas-study.md#the-ticket) or the request returns 403.

## Routes

| Method and path | Result |
| --- | --- |
| `GET /healthz` | `{"status":"ok"}` when the database responds. Outside the gate. |
| `POST /v1/turnstile/verify/` | Verifies the token and sets a signed cookie for 12 hours. |
| `GET /v1/ping` | `{"ok":true}` after the browser check. |
| `GET /v1/environments` | Sign-in options and microphone availability |
| `GET /v1/research/config` | Models, prompt, defaults and usage |
| `GET /v1/tts?text=…` | One WAV clip |

| Method and suffix on the student route | Result |
| --- | --- |
| `GET` with no suffix | Frame, latest session and chat |
| `POST /turns` | Reply to a question or Help |
| `GET /stream` | New check-ins as server-sent events |
| `POST /ratings` | Save a rating and optional note. |
| `PUT /settings` | Save settings for automatic check-ins. |
| `POST /transcriptions` | Transcribe a spoken question. |

## Sign in

The student route refreshes logs and returns up to 50 messages, oldest first.
Choose `chat=student` (default) or `chat=research`. Both include check-ins.
An unknown environment returns 404. Blank or oversized IDs and missing required class codes return 400.
Standalone IDs and class codes can each contain up to 100 characters.

```json
{
  "environment": "zany",
  "student_id": "S01",
  "class_code": "room-4",
  "frame": "https://vr.inviteai.org/?class=room-4&student=S01",
  "session_id": null,
  "playground": null,
  "messages": []
}
```

## Turns

| Field | Type and limits |
| --- | --- |
| `message` | String up to 2,000 characters. Empty means Help. |
| `overrides` | Object or null. An object routes the turn to research chat. |
| `speak` | Boolean. Set true to prepare speech clips. |

Overrides accept `model`, `prompt_template` (up to 20,000 characters), `temperature` (0 to 2),
`max_tokens` (16 to 4,096) and `trim_reply` (default true).

```json
{
  "session_id": "example-session",
  "student_message_id": 41,
  "playground": "Castle Crasher+",
  "reply": {
    "response_id": "6555fdc6-b9cd-44ab-ab73-eefd1cac7a44",
    "body": "Your robot stopped at the wall. What did you expect?",
    "question_type": "Debugging / Problem Diagnosis",
    "feedback": ["Error Flagging"],
    "speech": ["Your robot stopped at the wall.", "What did you expect?"]
  },
  "session_tokens": {"used": 5210, "limit": 150000}
}
```

Research replies add `model`, `prompt` and `tokens`.
Without logs, the API returns a null session and response ID and asks the student to run the program.
Token limits return 429. A failed model call returns 502.

## The check-in stream

`GET …/stream` starts at the latest check-in without replaying it.
Each `checkin` event contains a chat message and a `speech` array.
The server polls every two seconds and sends a keep-alive comment.
An open stream allows [automatic check-ins](../concepts/check-ins.md).

```text
event: checkin
data: {"id":57,"role":"agent","origin":"proactive","body":"What will you try next?","response_id":"6555fdc6-b9cd-44ab-ab73-eefd1cac7a44","trigger_type":"inactive","thumb":null,"created_at":"2026-12-01T14:00:00+00:00","speech":["What will you try next?"]}
```

## Ratings and settings

`POST …/ratings` accepts a `response_id` UUID, `thumb` of `up` or `down` and optional `comment` up to 2,000 characters.
Success returns 204. A reply outside that student's history returns 404.

`PUT …/settings` accepts the same `overrides` object as a turn.
Send `{"overrides":null}` to restore production settings. Success returns 204.

## Spoken questions

Upload a multipart `audio` field to `POST …/transcriptions`. The client stops after 30 seconds.
The API accepts up to 1,000,000 bytes and returns `{"text":"…"}`.
Empty files return 400, disabled transcription 404, oversized recordings 413 and transcription failures 502.

## The tutor's voice

`GET /v1/tts?text=…` accepts 1 to 500 characters and returns `audio/wav`.
A synthesis failure returns 500. The player requests one clip per spoken line.

## Research config

`GET /v1/research/config` returns `defaults`, `models`, `models_error`, `prompt_template`, `placeholders` and `session_tokens`.
If the model list fails, the production model remains available.
