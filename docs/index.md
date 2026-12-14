---
description: Use the INVITE Agent to ask for a hint in ZANY or VEXcode VR. See how the tutor uses program logs.
---

# INVITE Agent

The [INVITE Agent](https://agent.inviteai.org/) gives middle school students hints as they code a robot.
It uses the student's program and recent runs to suggest one thing to try.

![ZANY with a check-in in the chat and the 3D tutor on the right](images/agent.webp)

```mermaid
flowchart TB
    accTitle: How the tutor uses program logs
    accDescr: The Agent combines a question with program events and asks a language model for a short hint. It keeps a copy of the events and chat.
    logs[("Program logs")] -->|Read only| api["Agent"]
    student["Question"] --> api
    api --> db[("Events and chat")]
    api --> model["Language model"]
    model --> page["Hint in chat"]
```

## Where it works

The site chooses which [environments](concepts/environments.md) to offer.
INVITE's fork of ATLAS can open the Agent inside a study.

| Coding space | How to start | Program logs |
| --- | --- | --- |
| VEXcode VR | Use the same student ID in the Agent and VEXcode VR. | INVITE Institute Hub |
| ZANY | Enter the class code and student ID. | Link records in INVITE's ATLAS |
| [ZANY in a study](concepts/atlas-study.md) | Open the assigned activity from the study. | Study logs in INVITE's ATLAS |

## What a student gets

Type a question or press **Help**. The tutor can also take spoken questions, read replies aloud and
[check in](concepts/check-ins.md) when those features are available.
The server keeps the chat for the session. Reloading restores it.

The Agent reads program events. It has no reader for Engineering Notebook reflections.
See [what the Agent keeps](concepts/architecture.md#what-the-agent-keeps).

## Where to go next

- [Use the chat and research controls](guides/using-the-agent.md).
- [Try a sample session locally](quickstart.md).
- [Trace a reply](concepts/how-a-reply-is-made.md).
- [Configure the server](guides/configuration.md) or [look up an API route](reference/api.md).
