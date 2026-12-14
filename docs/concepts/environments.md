# Environments

Set `ENVIRONMENTS` to the coding spaces a site serves.
Each module in `server/agent/environments/` defines a frame, student key, log source and supported playgrounds.
All three use VEXcode VR's event format.

| ID | Student key | Supported playgrounds |
| --- | --- | --- |
| `vexcode-vr` | Student ID | GO-Mars |
| `zany` | Class code and student ID | Castle Crasher+, Coral Reef Cleanup, Art Canvas |
| `zany-study` | Study code and participant ID | Same as `zany` |

The server trims and lowercases each part of the key. A class code distinguishes students who share an ID across classes.
The [API](../reference/api.md) takes the ID in the path and `class_code` in the query.

## VEXcode VR

The Agent embeds `https://research-vr.vex.com/`. Sign in to VEXcode VR inside the frame with the ID you entered in the Agent.
The Agent reads the INVITE Institute Hub using a supplied token or a token it obtains from a Hub login.

## ZANY

After sign-in the Agent opens `https://vr.inviteai.org/?class=…&student=…`.
INVITE's fork of ATLAS stores the program logs in `link_record`. The Agent reads them through `ZANY_LOG_DSN`.

A `zany_link_forgotten` notice removes matching events.
When the key has no events left, the Agent deletes its messages, ratings, triggers and settings.
It keeps token counts without the student key. An hourly check looks for students whose source records are gone.

The Agent has no Wall Maze task. Its Reef task still mentions magnet pickup.
In [current ZANY](https://docs.inviteai.org/zany/guides/using-zany/), the robot must touch trash to collect it.

## ZANY in an ATLAS study

INVITE's ATLAS opens [the study environment](atlas-study.md) with a signed ticket.
It reads `log_record` and never appears in the sign-in form.

## Reading the logs

Sign-in and questions request the student's latest records. A failed read leaves earlier records available.
[Check-ins](check-ins.md) read new events from each source. Study reads cover only identities already held by the Agent.

Bulk reads advance a cursor. Reads overlap that cursor by two seconds and discard duplicates.
Without a cursor, the first bulk read covers `STUDENT_RECENCY_HOURS` (24 by default).
An individual read without a cursor has no time cutoff.

## Adding an environment

1. Define an `Environment`, its supported fields, tasks, blocks, milestones and scoring in `server/agent/environments/`.
2. Register it in `all_environments()` in that directory's `__init__.py`.
3. Test it with synthetic or approved fixtures in `server/tests/`.
4. Add its ID to the site's `ENVIRONMENTS`.
