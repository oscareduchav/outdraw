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

| Time | Picture | Source |
|---|---|---|
| 0–4 s | Black. A teacher starts talking and the first words land on the board. No logo. | real capture |
| 4–16 s | "The bot runs the code, reads the error, decides, tries again." The loop draws itself. | real capture |
| 16–24 s | "…until the tests pass, or it gives up after five." The same loop gains a stop condition. The gate shows `EVOLVE`. | real capture |
| 24–32 s | "Um… hold on." The board stays still (`WAIT`). A private Profe cue appears in the corner. | real capture |
| 32–40 s | Cut to "friends.": a voice in a call, a receipt and then a meme from the Gen-Z pack. | real capture (browser mic) |
| 40–45 s | Cut to "pitch.": a chart that grows with each number said. | real capture |
| 45–53 s | The board on the left, the OpenUI Lang that draws it streaming on the right. | real capture of the stream |
| 53–60 s | outdraw, one line, "rendered with OpenUI · built for Burn the Chat". | motion |

## What has to be true on screen

- Every board in the film comes from a real run of the app. The motion parts are the black open,
  the cuts between rooms and the end card.
- The gate labels (`WAIT`, `EVOLVE`, `NEW_SCENE`) are the app's own decisions, not drawn on top.
- The friends room is recorded with the browser mic, which works today. The Discord bot has only
  been tested against a fake voice connection, so the film does not show or claim Discord.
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
