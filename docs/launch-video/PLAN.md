# Launch video plan

A working plan for outdraw's Burn the Chat video. Nothing here is recorded or approved yet. The
storyboard with all the directions is [storyboard.html](storyboard.html) and the sound plan is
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

Directions A, B and C are in the storyboard for comparison. D is the current preference, not a
decision.

Each room starts where it happens and the camera goes into the board. The class opens on a photo
of a teacher and match-cuts to outdraw's board, the way the Kolmi trailer cut from a laptop to a
sheet of paper. The friends room opens on a Discord-style call and zooms into the shared screen.

| Time | Picture | Source |
|---|---|---|
| 0–3 s | A photo of a teacher at a dark board in a classroom. Her voice starts: "Okay. Today: how a bot fixes its own code." | generated image |
| 3–6 s | The camera pushes into the board until it fills the frame. "the bot." is written on it. | motion |
| 6–8 s | Match cut: the same words in the same place, now on outdraw's board. The cut lands on a word. | real capture |
| 8–18 s | "It reads the error, decides, and tries again." The loop draws itself. | real capture |
| 18–25 s | "…until the tests pass, or it gives up after five." The same loop gains a way out (`EVOLVE`). | real capture |
| 25–32 s | "Um… hold on." The board stays still (`WAIT`). A private Profe cue appears in the corner. | real capture |
| 32–35 s | A Discord-style call: the voice channel, a ring on whoever speaks, the board as the shared screen. "Wait, Marta paid for everything on Saturday, right?" | motion frame around a real capture |
| 35–41 s | The camera goes into the shared screen: the receipt, then a meme. "You said that in June." | real capture (browser mic) |
| 41–45 s | "pitch.": a chart that grows with each number said. It could open on a stage photo the same way. | real capture |
| 45–53 s | The board on the left, the OpenUI Lang that draws it streaming on the right. | real capture of the stream |
| 53–60 s | outdraw, one line, "rendered with OpenUI · built for Burn the Chat". | motion |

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
