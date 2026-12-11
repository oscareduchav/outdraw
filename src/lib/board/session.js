/**
 * Owns what happens between "something was said" and "the board changed". The rule throughout:
 * a scene only changes for something that renders. When generation fails, the last good board
 * stays and the words that did not make it get one more chance with the next turn.
 */
import { readBoardStream, readSceneMarker } from './boardStream.js'
import { createTurnQueue, mergeSpeech } from './turnQueue.js'

/** Most speech sent in one request; anything older stays in the transcript only. */
const SPEECH_LIMIT = 1500

function salvage(compiler, buffer) {
  try {
    return compiler?.finalize('', compiler.complete(buffer))
  } catch {
    return null
  }
}

export function createBoardSession({
  getScenes,
  setScenes,
  getSettings,
  /** `(packs) => Promise<{ preview, finalize, complete }>` for those component packs. */
  loadCompiler,
  onBusyChange,
  /** 'kept' | 'dropped' | 'partial' | 'fallback' */
  onNotice = () => {},
  /** The model decided on its own that this turn opens a new scene. */
  onSceneOpened = () => {},
  fetchImpl,
  idleTimeoutMs,
}) {
  let sceneSeq = 0
  let unsent = null

  const patch = (id, changes) => setScenes(getScenes().map((s) => (s.id === id ? { ...s, ...changes } : s)))

  async function run(turn, signal) {
    let carried = unsent
    unsent = null
    if (carried && turn.newScene && !carried.newScene) {
      await run({ ...carried, newScene: false, history: turn.history }, signal)
      if (signal.aborted) return
      unsent = null
      carried = null
    }
    const speech = carried ? mergeSpeech(carried, turn) : turn
    const text = speech.text.slice(-SPEECH_LIMIT)
    const attributed = String(speech.attributed || '').slice(-SPEECH_LIMIT)
    // Only this turn's own words are retried. Carrying older ones again would let one phrase
    // the model chokes on break every turn after it.
    const retry = { text: turn.text, attributed: turn.attributed }

    const settings = getSettings()
    const active = getScenes().at(-1) || null
    let evolving = Boolean(active) && !turn.newScene && !carried?.newScene
    const previous = evolving ? active.code : ''
    // Blocks already on screen may come from a pack that has since been switched off.
    const packs = evolving ? [...new Set([...active.packs, ...settings.packs])] : settings.packs
    let target

    function openScene() {
      do target = `scene_${++sceneSeq}`
      while (getScenes().some((scene) => scene.id === target))
      setScenes([
        ...getScenes(),
        { id: target, prompt: text, packs: settings.packs, mode: settings.mode, code: '', streaming: true },
      ])
    }
    const restoreActive = () =>
      patch(active.id, { code: previous, packs: active.packs, prompt: active.prompt, streaming: false })
    function splitOff() {
      evolving = false
      restoreActive()
      openScene()
      onSceneOpened(text)
    }

    if (evolving) {
      target = active.id
      patch(target, { streaming: true, prompt: text, packs })
    } else {
      openScene()
    }

    let buffer = ''
    let marker = null
    let compiler = null
    try {
      compiler = await loadCompiler(packs)
      const done = await readBoardStream({
        fetchImpl,
        idleTimeoutMs,
        signal,
        body: { ...settings, text, attributed, history: turn.history || [], currentCode: previous },
        onDelta(chunk) {
          buffer += chunk
          if (evolving && !marker) {
            marker = readSceneMarker(buffer)
            if (!marker) return
            if (marker.newScene) splitOff()
          }
          if (!chunk.includes('\n')) return
          const code = evolving ? compiler.preview(previous, buffer) : buffer.replace(/^\s*\/\/\s*@new-scene[^\n]*\n/i, '')
          patch(target, { code })
        },
      })
      signal.throwIfAborted()
      if (evolving && done.newScene) splitOff()

      const result = compiler.finalize(evolving ? previous : '', done.code)
      if (!result.ok) throw new Error('board-invalid')
      patch(target, { code: result.code, mode: settings.mode, streaming: false })

      if (done.source === 'upstream-fallback' || done.source === 'error-fallback') onNotice('fallback')
      else if (result.degraded) onNotice('partial')
    } catch (err) {
      if (signal.aborted) return // The board was cleared.
      console.warn(`[outdraw] board turn failed: ${err?.message || err}`)

      if (evolving) {
        restoreActive()
        unsent = retry
        onNotice('kept')
        return
      }
      // A new scene that got part of the way is worth keeping; an empty or broken one is not.
      const salvaged = salvage(compiler, buffer)
      if (salvaged?.ok) {
        patch(target, { code: salvaged.code, streaming: false })
        unsent = retry
        onNotice('partial')
      } else {
        setScenes(getScenes().filter((s) => s.id !== target))
        unsent = { ...retry, newScene: true }
        onNotice('dropped')
      }
    }
  }

  const queue = createTurnQueue({ run, onBusyChange })

  return {
    submit: (turn) => queue.push(turn),
    clear() {
      queue.clear()
      unsent = null
    },
    idle: queue.idle,
  }
}
