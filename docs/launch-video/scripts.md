# Launch video script

The script of the finished cut (58 seconds, 1920×1080, 60 fps), so it can be checked or
recorded again. It replaces the direction D plan in [PLAN.md](PLAN.md). The video file and the
code that renders it are not in this repository.

## Scenes

| Time | Picture | Words |
|---|---|---|
| 0–10 s | One lesson keeps drawing itself while the board changes: slate, chalkboard, whiteboard, slide, then a monitor with outdraw open | Narrator: "Slate. Chalk. Marker. Slides. But the board never listened. Until now." |
| 10–20 s | The pointer opens the toolbar and presses the mic. The loop appears, with its OpenUI Lang typing in the corner | Teacher: "Today: how a bot fixes its own code. It runs the code, and if it breaks, it reads the error, decides what to change, and tries again." |
| 20–29 s | The same board gains the five-try limit | Teacher: "And the bot keeps fixing the code until the tests pass, or it gives up after five tries." Narrator: "Add a thought, and the same board grows." |
| 29–33 s | The board holds | Teacher: "Um… hold on." Narrator: "Pause, and it waits." |
| 33–50 s | A voice channel rings, opens into the call, and outdraw joins. A receipt, then a meme | Narrator: "And it's made for Discord calls, too." Iris: "Wait, Marta paid for everything on Saturday, right? The pizza, the taxi and the cinema." Leo: "I'll pay her back." Iris: "You said that in June." |
| 50–58 s | The OpenUI Lang beside its board, then the logo | Narrator: "Every board is written live, in OpenUI. Outdraw. You just talk. It draws." |

## What is real

- The boards, transcripts and gate decisions come from spoken runs of the app in Chrome, with a
  local Whisper server and `google/gemini-4-neon-free`.
- The voices are synthetic and were fed to the app as its microphone.
- Waits are cut, and speech and captions are retimed. Each board took several seconds to arrive.
- The intro and the Discord-style call are illustrated. The receipt and the meme were drawn from
  the microphone, not from a call: the Discord bot has not been tested in a real one.

The end card says all of this in short. Keep it there unless the facts change.

## Recording it again

- Chrome, dark theme, `Asiduidad` on medium. Open the app with `?lang=en-US` so the microphone
  transcribes English.
- Class: Excalidraw pack, `Profe` mode. Friends: Gen-Z pack.
- Clear the board before each scene. After a board finishes, wait at least 6 seconds before the
  next line: the gate holds updates that come sooner.
- Keep each line under about 7 seconds. The mic closes a segment at 7.5 seconds and can cut a word
  in half.
- The model picks the components, so the receipt and the meme may need more than one take.
