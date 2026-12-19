# Launch video sound

How the sound for the launch video is planned. It follows the way the Kolmi trailer and the
Kolmi Explore film were mixed: every level is measured, and a person listens before anything is
published.

## The idea

The people talking are the soundtrack. Music sits lower than in a usual launch film, and sound
effects only mark what the board does: a stroke, a change, a new scene. A pause in speech stays
quiet, because the board staying still is part of what the film shows.

## Where sounds come from

| Source | Used for | How | Licence |
|---|---|---|---|
| ElevenLabs sound generation (`/v1/sound-generation`) | Designed hits: the end card, a riser, soft UI ticks | Two takes per prompt, `prompt_influence` about 0.6, picked by measurement | ElevenLabs plan terms |
| ElevenLabs music (`/v1/music`, `music_v1`, `force_instrumental`) | The music bed | A few takes of the exact length; plain prompts (composition plans returned long silences in earlier tests) | ElevenLabs plan terms |
| ElevenLabs text to speech (`eleven_v4`, `/with-timestamps`) | Only if there is a narrator or a fallback voice for a run | Plain tone tags such as `[natural, conversational]`; tags with quoted words get read aloud | ElevenLabs plan terms |
| ElevenLabs speech to text (`scribe_v1`) | Checking every voice take says exactly the script | Compare the transcript with the line | |
| Epidemic Sound, downloaded through Higgsfield | Recorded sounds that generation does poorly: paper, a receipt printer, pops | One download covers one track in one video; download again for another video | Epidemic Sound terms |
| Freesound | Extra recorded sounds | CC0 only; anything with attribution is left out | CC0 |

The ElevenLabs key is read from the `ELEVENLABS_API_KEY` environment variable and is never
committed. Every file used in the final mix is listed in [CREDITS.md](CREDITS.md).

## Sound for each moment (direction D)

| Moment | Sound |
|---|---|
| Black open, first words | Room tone only |
| A stroke draws | A soft pen or chalk scratch, very low, one per stroke group, not per line |
| `EVOLVE`, the same board changes | One short, dry tick |
| `WAIT`, the board holds | Nothing on top of room tone |
| `NEW_SCENE`, cut to another room | A short paper slide |
| A receipt appears | A thermal printer, trimmed to under a second |
| A meme lands | One pop |
| OpenUI Lang streams | Light keys, quieter with each repeat |
| End card | Music cleared, then a soft air bloom, a short riser and one tonal hit on the logo |

## Mix targets

- Delivery at **-14 LUFS integrated, -1 dBTP**, two-pass `loudnorm` with `linear=true`. Check with
  `ffmpeg -i mix.wav -af ebur128=peak=true -f null -`.
- Speech always on top. Music 18–22 dB under the speech while someone talks; sound effects
  10–15 dB under it.
- The music is ridden by hand as a gain curve computed from the speech, not with a sidechain
  compressor: it starts easing down 0.45 s before a phrase, holds 0.15 s after it, eases back up
  over 0.9 s, about 13 dB deep. Short pauses get a small breath and long ones a full return.
- Swells only in gaps where the picture turns, for example after the cut to a new room.
- The music goes down over the last second before the end card, so the logo lands on silence.
- Sound effects: peak-normalised to -6 dBFS before use, UI sounds filtered with
  `highpass=140,lowpass=6500`, placed 40 ms ahead of the picture, panned by screen position.
- Recorded speech gets gain and a limiter only. A synthetic voice gets the narrator chain:
  `highpass=80`, -2 dB at 250 Hz, +2 dB at 3.5 kHz, `deesser`, a 3:1 compressor, `alimiter`.

## Checks before publishing

- Loudness and true peak with `ebur128`.
- Each sound effect's level against the speech, measured per event.
- Every voice take through speech to text.
- A person listens on a phone and on a TV before the upload.
