/**
 * The companion bot: joins one voice channel (muted, not deafened) and feeds what it hears
 * into the bridge. Needs DISCORD_BOT_TOKEN, DISCORD_GUILD_ID and DISCORD_VOICE_CHANNEL_ID.
 * Discord blocks microphone access inside Activities, which is why this exists.
 */
import { once } from 'node:events'
import { attachVoiceReceiver, createVoiceBridge, whisperTranscriber } from './discordVoice.js'
import { getSmartTurn, pcm16ToFloat } from './gate/smartTurn.js'

export function discordBotConfig(env = process.env) {
  const config = {
    token: env.DISCORD_BOT_TOKEN || '',
    guildId: env.DISCORD_GUILD_ID || '',
    channelId: env.DISCORD_VOICE_CHANNEL_ID || '',
    lang: env.DISCORD_STT_LANG || 'es',
  }
  return config.token && config.guildId && config.channelId ? config : null
}

export async function startDiscordBot(config, { feed, whisperUrl, log = console }) {
  const [{ Client, Events, GatewayIntentBits }, voice, { default: OpusScript }] = await Promise.all([
    import('discord.js'),
    import('@discordjs/voice'),
    import('opusscript'),
  ])

  const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates] })
  const ready = once(client, Events.ClientReady)
  await client.login(config.token)
  await ready
  const guild = await client.guilds.fetch(config.guildId)

  let stopped = false
  let reconnectTimer = null
  let connection = null
  let receiver = null

  const publish = (event, data) => feed.publish(event, data)
  const onError = (err) => log.warn(`[discord] ${err?.message || err}`)
  const bridge = createVoiceBridge({
    transcribe: whisperTranscriber(whisperUrl, config.lang),
    scoreTurn: async (pcm) => {
      const model = await getSmartTurn()
      return model ? model.predict(pcm16ToFloat(pcm)) : null
    },
    publish,
    onError,
  })

  async function connectVoice(attempt = 0) {
    if (stopped) return
    const nextConnection = voice.joinVoiceChannel({
      guildId: config.guildId,
      channelId: config.channelId,
      adapterCreator: guild.voiceAdapterCreator,
      selfDeaf: false,
      selfMute: true,
    })
    connection = nextConnection
    await voice.entersState(nextConnection, voice.VoiceConnectionStatus.Ready, 30000)
    if (stopped) {
      nextConnection.destroy()
      return
    }
    receiver?.detach()
    receiver = attachVoiceReceiver(nextConnection, bridge, {
      createDecoder: () => new OpusScript(48000, 2, OpusScript.Application.AUDIO),
      resolveName: async (userId) => (await guild.members.fetch(userId)).displayName,
      endBehavior: voice.EndBehaviorType.AfterSilence,
      publish,
      onError,
    })

    // Discord moves voice servers now and then; wait briefly, then rejoin instead of dying permanently.
    nextConnection.on(voice.VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          voice.entersState(nextConnection, voice.VoiceConnectionStatus.Signalling, 5000),
          voice.entersState(nextConnection, voice.VoiceConnectionStatus.Connecting, 5000),
        ])
      } catch {
        nextConnection.destroy()
        if (stopped || attempt >= 3) {
          log.warn('[discord] left the voice channel')
          return
        }
        const delayMs = 2000 * (attempt + 1)
        log.warn(`[discord] voice disconnected; rejoining in ${delayMs}ms`)
        reconnectTimer = setTimeout(() => {
          connectVoice(attempt + 1).catch((err) => log.warn(`[discord] rejoin failed: ${err?.message || err}`))
        }, delayMs)
      }
    })
  }

  await connectVoice()
  log.log(`[discord] listening in channel ${config.channelId}`)

  return {
    isInCall: (userId) => guild.voiceStates.cache.get(userId)?.channelId === config.channelId,
    async stop() {
      stopped = true
      clearTimeout(reconnectTimer)
      receiver?.detach()
      connection?.destroy()
      await client.destroy()
    },
  }
}
