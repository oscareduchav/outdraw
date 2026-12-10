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

  const connection = voice.joinVoiceChannel({
    guildId: config.guildId,
    channelId: config.channelId,
    adapterCreator: guild.voiceAdapterCreator,
    selfDeaf: false,
    selfMute: true,
  })
  await voice.entersState(connection, voice.VoiceConnectionStatus.Ready, 30000)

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
  const receiver = attachVoiceReceiver(connection, bridge, {
    createDecoder: () => new OpusScript(48000, 2, OpusScript.Application.AUDIO),
    resolveName: async (userId) => (await guild.members.fetch(userId)).displayName,
    endBehavior: voice.EndBehaviorType.AfterSilence,
    publish,
    onError,
  })

  // Discord moves voice servers now and then; give it a chance to come back before leaving.
  connection.on(voice.VoiceConnectionStatus.Disconnected, async () => {
    try {
      await Promise.race([
        voice.entersState(connection, voice.VoiceConnectionStatus.Signalling, 5000),
        voice.entersState(connection, voice.VoiceConnectionStatus.Connecting, 5000),
      ])
    } catch {
      connection.destroy()
      log.warn('[discord] left the voice channel')
    }
  })
  log.log(`[discord] listening in channel ${config.channelId}`)

  return {
    isInCall: (userId) => guild.voiceStates.cache.get(userId)?.channelId === config.channelId,
    async stop() {
      receiver.detach()
      connection.destroy()
      await client.destroy()
    },
  }
}
