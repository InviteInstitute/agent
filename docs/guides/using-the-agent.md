# Using the Agent

## For students

If you're in a study on INVITE's fork of ATLAS, [open your ZANY activity](../concepts/atlas-study.md).
The tutor appears automatically when assigned. Finish the activity from the study page.

For a direct link, follow these steps.

1. Open [agent.inviteai.org](https://agent.inviteai.org/) or the link your teacher gave you.
2. Complete the browser check if it appears.
3. Pick your coding space if you see a choice.
4. Enter your student ID. For ZANY, enter your class code too.
5. Select **Start chat**. In VEXcode VR, use the same ID inside the coding window.
6. Run your program once so the tutor can see your code.

On short screens the chat can fold into a tab on the right. Select it to reopen the chat.

| To do this | Use |
| --- | --- |
| Ask a question | Type it and press **Send**, or press **Help** for a hint. |
| Ask aloud | If you see a microphone, press it to record and again to finish. The Agent turns your question into text and sends it. |
| Rate a reply | Choose a thumb. Use **Add a note** to explain your rating. |
| Make room | **Hide** folds the chat. The tab counts new replies. **Tutor** hides or shows the 3D tutor. |
| Turn off speech | Choose **Mute**. The tutor can still gesture. |
| Leave | Use **Sign out** on the direct site. Study sessions end through INVITE's ATLAS. |

Reloading returns to the session's chat. Keep names and private details out of questions and notes.

## For researchers

[Try Gemma 4 in Castle Crasher+](https://agent.inviteai.org/research?preset=castle-gemma).
Select **Start Castle test** and run a level 1 program in ZANY. Ask a question and open **Prompt**
below the answer to inspect the observations from the playground experiments. The
`{castle_context}` placeholder stays empty outside ZANY Castle Crasher+ level 1.

The test creates a fresh ZANY class for Test01. The usual logging applies. Gemma answers
questions and check-ins for that test identity. Reload to resume, or sign out to start a new
test. The link leaves your usual sign-in and saved research settings alone.

Use a test identity in the [research view](https://agent.inviteai.org/research).
**Chat** and **Research** switch views. The research page uses the Agent's [site gate](../concepts/architecture.md#the-gate).
It has no separate researcher sign-in.

| Control | Effect |
| --- | --- |
| Model | Pick a listed model. The menu marks the production model. |
| Temperature | Enter 0 to 2 or leave blank for the model default. |
| Max tokens | Enter 16 to 4,096 or leave blank for 240. |
| Trim replies to bite size | Keep the student length limit or view a longer response. |
| Prompt template | Use **Placeholders you can use** for the program, facts and chat. |

Check the banner before sending a question. **Production settings** uses the student chat.
**Custom settings are on** sends your turns to a separate research chat with model, prompt and token details.

Saved settings also affect that identity's automatic [check-ins](../concepts/check-ins.md).
Both chat histories include those check-ins. Select **Reset to production** when finished.
The usage meter shows the browser session's token budget.
