# Design

The Agent supports VEXcode VR and ZANY through one chat and [reply system](concepts/how-a-reply-is-made.md).

This repository replaces vex-chat-agent and vex-pedagogical-agent. Those two were one codebase
that forked in September 2026. After that every fix had to land twice, and the fork changed
how the tutor teaches as well as adding the avatar.

## What carries over

Students can ask a question, choose **Help**, rate a reply or leave a note.
Sites can enable [check-ins](concepts/check-ins.md) and spoken questions.
The optional 3D tutor speaks replies and pauses when hidden.

The Agent keeps the study's question types, feedback rules and prompt.
[Research controls](guides/using-the-agent.md#for-researchers) let the team test a model, prompt or sampling settings.
The site uses Turnstile and session and daily token limits.

## What changed

| Area | Current design |
| --- | --- |
| Coding spaces | Each [environment](concepts/environments.md) defines the frame, student key, log source and playground rules. Fields without a score skip progress rules. |
| History | PostgreSQL preserves chat across restarts. Each generated reply records its own context instead of one snapshot per session. |
| Requests | `POST …/turns` saves a question and returns a reply in one call. `/v1/tts` serves speech behind the gate. The old Unity form bridge and `/generate-feedback-*` routes are gone. |
| Schema | Container startup applies migrations and records them in `schema_migrations`. The old `switch_events` table is gone. |
| Page | Open Sans, blue bars, gold buttons and the dotted workspace match the coding tools. |

## How a student is addressed

The server builds `(environment, student_key)` from the student ID in the path and the optional `class_code` query.
It trims surrounding spaces and lowercases both values.
VEXcode VR uses the student ID. ZANY includes the class to distinguish repeated IDs.

## ZANY

Standalone ZANY receives the class and student ID in the link.
The Agent reads `link_record` in INVITE's fork of ATLAS.
[Study activities](concepts/atlas-study.md) use a signed ticket and `log_record`.
The original study design is in `docs/superpowers/specs/2026-11-26-atlas-study-agent-design.md`.
