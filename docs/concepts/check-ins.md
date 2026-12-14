# Check-ins

A check-in appears as **Checking in** without a student asking for help.
Sites start with check-ins off. Set `CHECKINS_ENABLED=true` only when the site should message students.

## The daemon

The API checks enabled sources every 5 seconds while sending messages.
Quiet intervals double up to 30 seconds. A failed pass waits 30 seconds.

Each pass reads new logs and checks the latest session for each student active in the last 24 hours.
The Agent saves new triggers even when the page is closed.
It sends a message only for a new, enabled trigger on a supported playground with a connected
[check-in stream](../reference/api.md#the-check-in-stream).

## The triggers

The shared engine compares successive programs within a playground.
Edit distance counts changes to blocks, fields and connections. A large change can contribute to both Explorer and Step-by-Step.

| Trigger | Rule | Feedback |
| --- | --- | --- |
| Wheel-spinning | Six unchanged reruns. A subsequent edit resets the alert. | Reassure and Encourage Testing (Diagnose) |
| Resilience | An edit after at least four unchanged reruns | Evidence-Based Praise |
| Explorer | An edit distance of 13 or more in one comparison | Encourage Testing (Diagnose) |
| Step-by-Step | Six successive edits by default, five on Reef. An unchanged rerun resets the count. | Evidence-Based Praise |
| Inactive | Four minutes without events. Repeat every ten minutes while idle. | Reassure and Question |

The engine defines thresholds in `learner_models/constants.py`.
Use `TRIGGER_DISABLED` to record selected types without sending messages, for example `inactive,explorer`.
See [timing and other settings](../guides/configuration.md#check-ins).

## How a check-in is written

The [reply logic](how-a-reply-is-made.md) uses the trigger's feedback classes and a plain description of the behavior.
It omits the trigger name and skips question classification.

Saved research settings for that student apply. Check-ins appear in both chat histories.
Their tokens count toward the site's daily total.
