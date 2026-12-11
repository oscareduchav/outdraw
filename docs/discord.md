# Discord: Activity and Voice Bot

## Browser call and screen share

One person can run outdraw and share its window in a call. With Whisper running, open the call
in a browser tab, select **Llamada en navegador** in outdraw and press **Escuchar llamada**.
Choose the call tab and enable audio sharing in the browser picker. Outdraw mixes that audio with
the host's microphone for transcription; it does not transmit the captured screen or play the
audio back. The other participants only need to watch the shared outdraw window.

The browser and operating system decide which audio sources can be shared. If the picker does
not provide an audio track, outdraw stops the capture and reports it. This path has automated
capture tests but has not yet been checked in a real call.

## Discord bot and Activity

outdraw is the same web app in a browser tab and inside a Discord Activity. Discord blocks microphone access inside Activities, so call audio comes from a companion bot that sits in the voice channel.

```
voice channel ──Opus per speaker──▶ bot (server/discordVoice.js)
                                     │ decode → 16 kHz → Whisper + Smart Turn
                                     ▼
                          GET /api/voice/feed (SSE, one way)
                                     ▼
                  board: speech buffer → /api/gate → /api/board/stream
```

The first connected board generates scenes from the call. The server sends its updates to the
other boards and supplies the latest snapshot to new or reconnecting participants. If the
generating board disconnects, another connected board takes over. The snapshot lives in server
memory, is lost on restart, and is cleared five minutes after the last board disconnects. This is
one shared board per configured voice channel; editing and poll votes are not synchronized.
If the generating client disconnects before a spoken turn is processed, that turn may be lost.

> **Verified so far:** the voice path with a fake connection, a mocked Activity handshake, and
> shared-board snapshots and producer handover with multiple simulated clients
> (`tests/discord.test.mjs`). It has **not** been connected to Discord yet.

## 1. Create the application

In the [Discord Developer Portal](https://discord.com/developers/applications):

1. **New Application.** Copy the *Application ID* and, under **OAuth2**, the *Client Secret*.
2. Under **Bot**, reset and copy the token. No privileged intents are needed.
3. Invite the bot: **OAuth2 → URL Generator**, scope `bot`, permissions *View Channel* and *Connect*.
4. In Discord, enable Developer Mode and copy the server ID and the voice channel ID.

## 2. Configure

In `.env`:

```bash
VITE_DISCORD_CLIENT_ID=      # Application ID
DISCORD_CLIENT_SECRET=
DISCORD_BOT_TOKEN=
DISCORD_GUILD_ID=
DISCORD_VOICE_CHANNEL_ID=
DISCORD_STT_LANG=es          # language Whisper should expect
```

The bot needs the Whisper server (`WHISPER_URL`) running. Run `npm run models:download` once for end-of-turn detection.

## 3. Voice bot with a normal browser

```bash
npm run dev
```

The server logs `[discord] listening in channel …`. Open the web app, set the harness to **Discord**, and talk in the channel. This is the fastest way to test.

**Tell the people in the call that it is being transcribed.**

## 4. Inside Discord as an Activity

1. Expose the dev server over HTTPS, for example `cloudflared tunnel --url http://localhost:5173`.
2. In the portal: **Activities → Settings**, enable Activities. Under **URL Mappings** map `/` to the tunnel host.
3. Under **OAuth2 → Redirects**, add a placeholder such as `https://127.0.0.1`.
4. Join a voice channel and start the Activity from the Activities button.

Without `VITE_DISCORD_CLIENT_ID`, or outside Discord, the app behaves as a normal web page.

## Who can read the call feed

| Request comes from | Access |
|---|---|
| This machine (localhost) | Allowed |
| A tunnel or any other host | Only with a ticket. The Activity gets one after Discord confirms the user **and** the bot sees that user in its voice channel. Tickets expire after 6 hours. |

The other API routes have no authentication. While a tunnel is open, anyone who has its URL can call `/api/board/stream` and spend your LLM credits, so close it when you finish.

## Known limits

- One voice channel per server process.
- External `WebImage` URLs are proxied through `/api/image-proxy` so they pass Discord Activity CSP without leaking third-party hosts.
