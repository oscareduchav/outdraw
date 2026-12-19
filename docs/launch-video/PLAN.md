# Launch video plan

A working plan for outdraw's Burn the Chat video. Nothing here is recorded or approved yet. The
storyboard is [storyboard.html](storyboard.html) and the sound plan is
[sound.md](sound.md). The reasoning behind the entry is in [../launch-strategy.md](../launch-strategy.md).

## What the entry needs

From [launch-strategy.md](../launch-strategy.md), checked on the contest site:

- A video of about one minute on YouTube or Loom.
- OpenUI doing real work in the product, shown on screen.
- A public X or LinkedIn post that tags OpenUI (`@openuidev`).
- A repository or package link the judges can open. The repository is private today.
- Deadline: 20 December, 11:59 p.m. Pacific time.

## Proposed direction (D): the class first, then the other rooms

The teacher's board carries most of the minute. The other rooms from the landing (friends and
pitch) follow as a short beat, so a viewer understands the same voice works anywhere, without
taking the focus off the class. The friends room is where the memes show up.

Directions A, B and C are in [directions.html](directions.html) for comparison. D is the current preference, not a
decision.

Each room starts where it happens and the camera goes into the board. The class opens on a photo
of a teacher and match-cuts to outdraw's board, the way the Kolmi trailer cut from a laptop to a
sheet of paper. The friends room opens on a Discord-style call and zooms into the shared screen.

The shot-by-shot version, with real captures of each board, camera moves and sound, is
[storyboard.html](storyboard.html). In short:

| Time | Picture | Source |
|---|---|---|
| 0–2.5 s | «class.» over a photo of a teacher at an empty chalkboard. "Okay. Today: how a bot fixes its own code." | generated photo |
| 2.5–5.5 s | Push into the board; match cut on «code» to outdraw's dark board. | motion, then real capture |
| 5.5–16 s | The loop draws itself; the camera follows each stroke. | real capture |
| 16–24 s | "…or it gives up after five tries." The same scene gains a five-try branch (`EVOLVE`). | real capture |
| 24–30 s | "Um… hold on." The board holds (`WAIT`) and a Profe cue appears. | real capture (mic) |
| 30–33 s | «friends.» over a Discord-style call; the board is the shared screen. | motion around a real capture |
| 33–39 s | Into the share: a receipt, then a meme. | real capture (browser mic) |
| 39–45 s | «pitch.» over a stage photo, then a chart that grows with each number. | generated photo, then real capture |
| 45–53 s | The board on the left, its OpenUI Lang streaming on the right. | real capture of the stream |
| 53–60 s | outdraw · talk. it draws. · rendered with OpenUI · built for Burn the Chat | motion |

The earlier directions (A, B, C and the first sketch of D) are in [directions.html](directions.html).

## The match cut

- The classroom photo is generated (as the Kolmi trailer's laptop and CRT were), with the board
  empty and dark so the first words can be laid on it at the exact place they appear in outdraw.
- Match the board's position, size and the first words' baseline between the photo and the
  capture; grade the photo so its blacks sit near the board's black.
- Keep effects (grain, blur) finished before the cut, so the type does not change weight across it.

## The Discord-style call

The window is drawn as motion, in the landing's illustrated style, around a real capture of the
board. The Discord bot has only been tested against a fake voice connection, so either test it in
a real call before recording, or mark the window as illustrated, as the landing does.

## The meme

The friends room should land on a meme people recognise from X. The meme bank only accepts
public domain, CC0 or original images (`AGENTS.md`), and the shot has to come from the app, so a
viral image cannot be used as it is. The plan: pick the viral format, generate an original image
in that format, add it to `server/memeBank.json` with its source, and record the board showing it.
Which format is still open.

## The gate's models

The film can show that small local models decide when the board moves: Smart Turn (has the
speaker finished?) and EmbeddingGemma (is it the same topic?) run on the CPU in under 300 ms per
decision, next to the rules. That is true today and fits the `WAIT` shot.

outdraw's own trained gate (`ml/train_gate_colab.ipynb`) has only run in smoke mode, so the film
cannot call it a trained model yet. To say it, run the real training, load the result with
`OUTDRAW_GATE_MODEL` and record the film with it.

## What has to be true on screen

- Every board in the film comes from a real run of the app. The motion parts are the black open,
  the cuts between rooms and the end card.
- The gate labels (`WAIT`, `EVOLVE`, `NEW_SCENE`) are the app's own decisions, not drawn on top.
- The friends board is recorded with the browser mic, which works today. The Discord-style window
  around it follows the note above.
- Memes come from the meme bank (public domain, CC0 or original). A generated video of the
  friends room is possible, but it would have to be labelled as an illustration, and the jury
  scores a real demo.
- No claims about accuracy, latency, many users at once or a public app.

## Recording

1. Write the three conversations (class, friends, pitch) as short scripts with natural pauses
   and one filler moment for the `WAIT` beat.
2. Record each one as a real run: two or three people talking into the browser mic, with the
   board shared full screen at 1920×1080. A synthetic voice played into the mic is the fallback.
   The board is still real in that case, but say so if asked.
3. Keep the raw run, the transcript and the gate decisions of each take, so any beat in the film
   can be traced back to a run.
4. Record the OpenUI Lang stream for the same turn that the board shows in the 45–53 s shot.

## Building the film

- Picture: the real captures are cut together with a few motion pieces (open, room titles, end
  card) built as HTML scenes whose look at second `t` depends only on `t`, rendered frame by
  frame with a headless browser and joined with ffmpeg. 1920×1080, 30 fps.
- Look: the landing's black board, warm white strokes, Inter for words and a handwritten face
  for the drawn labels. No strong accent colour (see `AGENTS.md`).
- Sound: [sound.md](sound.md).

## Delivery checklist

- [ ] Direction chosen (A, B, C or D).
- [ ] Three real runs recorded, transcripts and gate decisions kept.
- [ ] Rough cut at the right length, then the sound mix.
- [ ] Master `outdraw-launch-1080p.mp4` at -14 LUFS, -1 dBTP.
- [ ] Sound and music credits written in [CREDITS.md](CREDITS.md).
- [ ] Repository or package accessible to the judges.
- [ ] Video on YouTube or Loom.
- [ ] Public post tagging `@openuidev`, with the video and the link.
- [ ] Entry submitted on the contest site.

## Open questions

- Which direction: A, B, C or D.
- A narrator, or only the people in the conversation.
- Who speaks in the recorded runs.
- Whether the repository goes public or the judges get access another way.
