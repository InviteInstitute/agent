# ZANY in an ATLAS study

In [INVITE's fork of ATLAS](https://docs.inviteai.org/atlas/guides/running-a-study/),
the study team assigns the Agent to individual students. The activity settings still apply to the class.

```mermaid
flowchart TB
    accTitle: Open a study activity with the Agent
    accDescr: The study opens the Agent with a signed ticket. The Agent frames ZANY, which sends program events to the study log. The Agent can read those events.
    study["Study activity"] -->|Signed ticket| agent["Agent page"]
    agent -->|Session| zany["ZANY"]
    zany --> logs[("Study program logs")]
    logs -.->|Read only| agent
```

## Who gets the Agent

In **Roster**, choose **With the INVITE Agent** when adding students or change **INVITE Agent** on an existing row.
The sandbox disables this option.

INVITE's ATLAS opens the Agent when the student has the assignment, collection is allowed and the site has its signing secret.
Otherwise the activity opens in ZANY alone. This includes students who decline or stop sharing.

## The ticket

INVITE's ATLAS opens `/study#ticket=…`. The fragment stays out of the initial page request.
The ticket lasts 12 hours and identifies the study, study code, participant and session.

`server/agent/study.py` verifies a base64url JSON payload followed by a dot and a hex HMAC-SHA256 signature.
The client sends `X-Study-Ticket` on API calls and `?ticket=` for the check-in stream and voice clips.
Keep tickets and request URLs private.

The API checks the study code and participant ID against the ticket.
Missing, invalid, mismatched or expired tickets return 403 on study requests.
A valid ticket satisfies Turnstile. The token budget uses the browser cookie when present, otherwise the ticket.

## What the student sees

The study step bar stays above the Agent and ZANY. The Agent skips its sign-in form and **Sign out** button.
On **I'm finished** or **Back**, INVITE's ATLAS asks the nested ZANY frame to send pending logs.
It waits up to three seconds before continuing.

## The logs

The `zany-study` environment reads `log_record` by study code and participant ID.
Opening the Agent starts a student-specific read. Background reads are limited to students the Agent already holds.
Standalone links use a separate environment. Neither reader requests Notebook events.

## Deleting a student

INVITE's ATLAS sends `zany_forgotten` with the study, code and participant when it deletes study logs.
The Agent deletes events, messages, ratings, triggers and settings for that code and participant.
Token counts remain without the student key.
An hourly check catches missing students whose source records are all gone.

## Setting it up

1. Set the same private value in `AGENT_STUDY_SECRET` for the Agent and `agent_study_secret` for INVITE's ATLAS.
2. Give the Agent's read-only database role `SELECT` on `log_record`.
3. Add `zany-study` to `ENVIRONMENTS`.
4. Allow the Agent to frame ZANY with `Content-Security-Policy: frame-ancestors 'self' https://agent.inviteai.org`.

On the INVITE server, the Agent reads `/etc/agent/zany.env`. Manage nginx and grants through
[InviteInstitute/infra](https://github.com/InviteInstitute/infra).
