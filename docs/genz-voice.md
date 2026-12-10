# The `genz` Voice and Visual Register (EN + ES)

How the `genz` pack should sound and look, and what that is based on. The enforceable part lives in [server/genzVoice.js](../server/genzVoice.js) (system prompt rules + a lint the tests run over the offline generator and the meme bank).

Checked on December 9–10, 2026. Platform feeds (X, TikTok, Discord, Reddit) were **not** scraped; claims about them come from the secondary sources linked below.

## 1. Findings

### Register

- **Capitalisation carries tone.** Lowercase reads as casual and unbothered, a fully capitalised sentence can read as formal, all caps reads as shouting, and capitals are kept for deliberate emphasis or sarcasm ([Brandcenter Culture Lab](https://www.brandcenterculturelab.com/posts/how-gen-z-turned-capitalization-into-a-social-faux-pas)).
- **The deadpan non-reaction is itself a format** ([Gen Z stare](https://en.wikipedia.org/wiki/Gen_Z_stare)).
- **2026 formats are flat statements over a fitting image**, e.g. "He is 20 years old" dropped under any achievement, or declaring something unglamorous "kinda chic"; "-maxxing" and "mogging" went mainstream ([ayerhs, The Memes That Defined 2026](https://ayerhsmagazine.com/2026/11/19/memes-of-2026/)).

### Spanish

- Terms reported in current use include *aura* ("+1000 de aura"), *basado*, *charca* and *funar* ([ARA](https://es.ara.cat/lengua/charca-tienes-mil-aura-10-expresiones-generacion-z-no-entiendes_1_5666005.html)), and *lache*, *campear* and *NPC* ([Revista Rambla, June 2025](https://www.revistarambla.com/el-lenguaje-de-la-generacion-z-y-alfa-en-espana-una-radiografia-de-la-jerga-juvenil/)).
- Youth vocabulary is *cronolectal*: much of it is dropped as the cohort ages, and a word that was current a few years ago becomes "what older people say" ([Infobae, interview with linguist Santiago Kalinowski](https://www.infobae.com/sociedad/2026/02/24/de-farmear-aura-a-beige-flag-las-diez-palabras-favoritas-de-los-adolescentes-y-como-interpretar-el-nuevo-diccionario-juvenil/)).

### Sources reviewed as data

| Source | What it is | How it is used here |
|---|---|---|
| [kaspercools/genz-dataset](https://github.com/kaspercools/genz-dataset) (MIT) | ~140 slang terms and ~70 emojis, last pushed June 2023 | A snapshot that already includes *yas*, *sksksk*, *dank*: useful as evidence of what has gone stale. Nothing is copied. |
| [avayyyyyyy/BrainRot](https://github.com/avayyyyyyy/BrainRot) (no license) | Next.js generator of TTS "brainrot" video scripts | Only read. Its own prompt warns against overdoing slang "to the point of cringe". |
| [Humnet](https://humnet.snlt.es/) (Doina Repede, Universidad de Granada) | Academic corpus of Spanish-language digital humour: 3,358 samples, 2,529 of them memes, when checked | **Cited only.** It is CC BY-NC-ND 4.0, limited to educational/research use, and [its terms](https://humnet.snlt.es/condiciones-de-uso/) forbid using the site or corpus to train AI models. It must not be added to the repo, the meme bank or `ml/` training data. |
| [Make it Meme](https://makeitmeme.com/help/) | Multiplayer meme party game | Mechanics we borrow: upvote / meh / downvote scoring (everyone upvoting = 1000 points, downvotes subtract proportionally, meh is neutral), [four modes](https://makeitmeme.com/app/) including *Same Meme*, and [user-made template packs](https://makeitmeme.com/studio/). Its internal text-box format was not inspected (Studio needs a paid account); the slot schema in `server/memeBank.json` is our own. |

## 2. Rules we derive

These are design judgements built on the findings above, not facts about a generation.

1. **Speak the speaker's language.** Spanish in, Spanish out. Never translate their words.
2. **lowercase, short, flat.** No exclamation marks, no all caps, no emoji strings. Lowercase is not sloppy: Spanish keeps its accents and ñ.
3. **Dry contrast over punchlines:** the claim vs. what happened.
4. **Quote the speaker.** "es un cambio de dos líneas" under a staring cat beats any invented slogan.
5. **Slang is seasoning, not the voice.** It expires fast, so the default copy uses plain words.
6. **One block is usually the whole joke.** A second one has to add something.
7. **Raw crops, no decoration.** Real photos and paintings cropped hard, white caption strips, no die-cut stickers, tilted uppercase badges or "trading card" frames.

| Instead of | Write |
|---|---|
| `PILAS PUESTAS` | `va tirando` |
| `TRAP CARD` + `PROD EN LLAMAS` | `desplegar un viernes a las once` |
| `NO CHAT` · `LIVE` stickers | `ya.` |
| `HOT TAKE` badge | just the question |

## 3. Meme bank images

Every raster template in `public/memes/` is a Wikimedia Commons file marked **public domain or CC0**, downscaled (one is cropped to the eyes). Three formats are original flat drawings. Famous copyrighted templates (stock photos, film stills) are deliberately not redistributed. Author, license and source URL for each file are in [server/memeBank.json](../server/memeBank.json).
