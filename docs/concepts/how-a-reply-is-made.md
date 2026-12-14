# How a reply is made

`server/agent/feedback.py` uses the student's latest program, runs and chat to write a hint.
A spoken question first becomes text. The **Help** button sends “Help”.

```mermaid
flowchart TB
    accTitle: From a question to a hint
    accDescr: Program events determine the feedback style. The question determines what help to offer. The model combines both with the code and chat.
    events["Program events"] --> context["Work pattern<br/>and progress"]
    context --> tone["Feedback classes"]
    ask["Question"] --> type["Question type"]
    type --> prompt["Prompt with<br/>code and chat"]
    tone --> prompt
    prompt --> hint["Short reply"]
```

## The steps

1. Refresh the student's program logs. If the source fails, use the events already stored.
2. Measure activity since the latest playground change.
3. Select feedback classes from the work pattern and persistence.
4. Classify the question to choose what help to offer. [Check-ins](check-ins.md) use the trigger instead.
5. Send the task, allowed blocks, program, observations, feedback guidance and up to six recent chat messages to the model.

The server removes model reasoning and stray labels. Student replies have a target of two sentences and 40 words.

## When the Agent answers without the model

| Situation | Response |
| --- | --- |
| No program events | “Run your project once so I can see your code, then ask me again.” |
| Unknown playground | List the supported playgrounds. |
| Run in progress | Ask the student to press Stop and ask again. |

## The measurements

`server/agent/situation.py` uses event times, edits, pauses and results to describe the current playground.
A session can contain several playgrounds.

| Measure | Source |
| --- | --- |
| Progress | GO-Mars uses a five-point goal. Castle uses 8,050 kg as a reference. Reef and Art Canvas have no fixed percentage. |
| Activity | Events per minute, time on task, runs and pauses after runs |
| Work pattern | Edit and run sequences, including periods of stalled progress |
| Persistence | Expected completion, high persistence, early exit or work in progress |
| Errors and milestones | Reported errors and the playground's checkpoints |

## Feedback classes

`server/agent/pedagogy.py` defines 14 classes with descriptions and examples.

| Work pattern | Feedback |
| --- | --- |
| Long stall | Error Flagging |
| Progress rises | Elaborate |
| Progress stays flat | Reassure |
| Progress falls, or snap and test | Inform |
| Trial and error | Partial Correctness. Add Evidence-Based Praise for expected completion, Reassure for high persistence or How To for early exit. |
| Code abandonment | Encourage Testing (Diagnose) for expected completion or early exit. Use Reassure and Elaborate for high persistence. |
| Step-by-step elimination | Hint |
| No match | Question |

The remaining classes are Positive Feedback, Corrective Guidance, Remind and Next Step.

## Question types

The classifier returns a number. An unreadable answer, failed call or six-second timeout falls back to General.

| Question type | How to help |
| --- | --- |
| Task / Goal Understanding | Explain one rule or scoring fact and connect it to a goal. |
| Action / Strategy / Solution Support | Start with a small hint. Add detail after another attempt. |
| Debugging / Problem Diagnosis | Compare expected and actual results. Suggest one cause and a test. |
| General / Unclear Help-Seeking | Ask the student to choose the kind of help they need. |

The prompt asks the model to leave the solution to the student.

## What is kept

For generated replies, `messages` stores the model and context, including the situation, prompt, settings and tokens.
A fixed reply records its reason. A request without a session has no stored turn.
See [Agent storage](architecture.md#what-the-agent-keeps).
