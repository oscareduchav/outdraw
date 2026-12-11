import { turnProbabilityFromBlob } from './turnAudio.js'

/**
 * Browser speech + simulated session harness for Outdraw.
 * Prefers local Whisper (/api/transcribe with VAD chunking) when available so Chromium/Brave
 * never hits Google Web Speech blocks or silent timeouts; falls back to SpeechRecognition.
 */

export const DEMO_STREAMS = {
  class: {
    label: 'Clase en vivo (Agentes)',
    lines: [
      'Hoy vemos cómo funciona un agente de IA por dentro: percibe el entorno, decide qué hacer y ejecuta una herramienta.',
      'La clave es que ese ciclo se repite en bucle hasta resolver la tarea o pedir confirmación humana.',
      'Para no olvidar lo de ayer necesita dos memorias: una corta para la sesión actual y una larga entre días.',
      'Ojo con darle autonomía total sin control: conviene fijar qué pasos requieren confirmación antes de ejecutar.',
    ],
  },
  discord: {
    label: 'Llamada en Discord (Colegas)',
    lines: [
      'Tío, nuestro bot de Discord se ha quedado pillado otra vez porque tres personas hablaron a la vez en la llamada.',
      'Necesitamos una cola de turnos y ver en directo quién está hablando sin llenar el canal de spam.',
      'Imagina comparar lo que tarda el modelo rápido en 400ms contra el grande en 4 segundos cuando estamos de coña.',
      'Pon un veredicto visual ya mismo de si desplegamos hoy viernes a las 11 de la noche o es suicidio en producción.',
    ],
  },
  pitch: {
    label: 'Pitch de Hackathon',
    lines: [
      'Todo el mundo mete un chat lateral dentro de su app, incluso cuando estás hablando en voz alta en clase o en llamada.',
      'Outdraw invierte la pantalla: tú solo hablas y la pizarra decide si sacar un diagrama, una gráfica o un meme en tiempo real.',
      'El mismo motor cambia de estilo al vuelo: modo visualizador o profe, pack elastic, excali o genz, y vista centrada o lienzo.',
    ],
  },
}

export function supportsSpeechRecognition() {
  return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition)
}

function pickRecorderMime() {
  if (typeof MediaRecorder === 'undefined') return ''
  for (const mime of ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']) {
    if (MediaRecorder.isTypeSupported(mime)) return mime
  }
  return ''
}

export function createWhisperMicSession({ lang = 'es', onInterim, onFinal, onSpeech, onError, onStateChange, onLevel, getStream, releaseStream } = {}) {
  let stopped = false
  let stream = null
  let audioCtx = null
  let meterTimer = null
  let recorder = null
  let active = false
  let transcribing = 0
  // Transcriptions are delivered in the order they were spoken.
  let delivery = Promise.resolve()
  let finishSegment = () => Promise.resolve()

  function cleanup() {
    stopped = true
    active = false
    transcribing = 0
    clearInterval(meterTimer)
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop()
      } catch {
        // Ignore stop race.
      }
    }
    recorder = null
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    releaseStream?.()
    audioCtx?.close().catch(() => {})
    audioCtx = null
    onLevel?.(0)
    onStateChange?.(false)
  }

  async function transcribeBlob(blob, pauseMs) {
    if (!blob || blob.size < 1800) return
    transcribing++
    onInterim?.('Transcribiendo...')
    const turn = turnProbabilityFromBlob(blob, audioCtx)
    const previous = delivery
    let done
    delivery = new Promise((resolve) => (done = resolve))
    try {
      const res = await fetch(`/api/transcribe?lang=${encodeURIComponent(lang)}`, {
        method: 'POST',
        headers: { 'Content-Type': blob.type || 'audio/webm' },
        body: blob,
        signal: AbortSignal.timeout(25000),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error || `HTTP ${res.status}`)
      }
      const data = await res.json()
      const text = String(data?.text || '').trim()
      const turnProbability = await turn
      await previous
      if (text) onFinal?.(text, { turnProbability, pauseMs })
    } catch (err) {
      onError?.(`Whisper: ${err?.message || 'error'}`, { fatal: false })
    } finally {
      transcribing = Math.max(0, transcribing - 1)
      if (transcribing === 0) onInterim?.('')
      // A segment that failed must not let later ones overtake those still in flight.
      previous.then(done)
    }
  }

  function startSegment(mimeType, stateRef) {
    if (stopped || !stream) return
    const chunks = []
    const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
    recorder = rec
    stateRef.spokeInSegment = false
    stateRef.segmentStartedAt = performance.now()

    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data)
    }

    rec.onstop = () => {
      if (!rec.__hadSpeech || !chunks.length) return
      const blob = new Blob(chunks, { type: mimeType || 'audio/webm' })
      transcribeBlob(blob, rec.__pauseMs || 0)
    }

    rec.start(250)
    // Closing the mic mid-sentence still transcribes what was said.
    finishSegment = () => {
      if (rec.state !== 'recording' || !stateRef.spokeInSegment) return Promise.resolve()
      rec.__hadSpeech = true
      const transcribe = rec.onstop
      return new Promise((resolve) => {
        rec.onstop = () => {
          transcribe()
          resolve()
        }
        rec.stop()
      })
    }
  }

  return {
    async start() {
      if (active) return
      if ((!getStream && !navigator?.mediaDevices?.getUserMedia) || typeof MediaRecorder === 'undefined') {
        onError?.('Este navegador no permite grabar audio por micrófono.')
        releaseStream?.()
        return
      }
      stopped = false
      try {
        stream = getStream ? await getStream() : await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        })
      } catch (err) {
        onError?.(err?.name === 'NotAllowedError' ? 'Permiso de micrófono denegado.' : err?.message || 'mic-error')
        cleanup()
        return
      }

      const mimeType = pickRecorderMime()
      audioCtx = new AudioContext()
      const src = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 1024
      src.connect(analyser)
      const pcm = new Float32Array(analyser.fftSize)

      const stateRef = {
        spokeInSegment: false,
        lastVoiceAt: performance.now(),
        segmentStartedAt: performance.now(),
      }

      active = true
      onStateChange?.(true)
      startSegment(mimeType, stateRef)

      meterTimer = setInterval(() => {
        if (stopped || !recorder) return
        analyser.getFloatTimeDomainData(pcm)
        let sum = 0
        for (let i = 0; i < pcm.length; i++) sum += pcm[i] * pcm[i]
        const rms = Math.sqrt(sum / pcm.length)
        const level = Math.min(1, rms * 14)
        onLevel?.(level)

        const now = performance.now()
        if (rms > 0.015) {
          stateRef.spokeInSegment = true
          stateRef.lastVoiceAt = now
          onSpeech?.()
          if (transcribing === 0) onInterim?.('Escuchando voz...')
        }

        const segAge = now - stateRef.segmentStartedAt
        const silenceAge = now - stateRef.lastVoiceAt

        if (!stateRef.spokeInSegment && segAge > 4000) {
          const prev = recorder
          prev.__hadSpeech = false
          if (prev.state === 'recording') prev.stop()
          startSegment(mimeType, stateRef)
        } else if (stateRef.spokeInSegment && (silenceAge > 950 || segAge > 7500)) {
          const prev = recorder
          prev.__hadSpeech = true
          prev.__pauseMs = silenceAge
          if (prev.state === 'recording') prev.stop()
          startSegment(mimeType, stateRef)
        }
      }, 80)
    },
    /** Resolves once everything said before closing has been delivered to `onFinal`. */
    async stop() {
      const lastSegment = finishSegment()
      finishSegment = () => Promise.resolve()
      cleanup()
      await lastSegment
      await delivery
    },
    isActive: () => active,
  }
}

export function createBrowserSpeechSession({ lang = 'es-ES', onInterim, onFinal, onSpeech, onError, onStateChange } = {}) {
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  if (!SR) {
    onError?.('SpeechRecognition no disponible en este navegador.')
    return null
  }

  const rec = new SR()
  rec.lang = lang
  rec.continuous = true
  rec.interimResults = true

  let active = false
  let wantActive = false
  let ended = null

  rec.onstart = () => {
    active = true
    onStateChange?.(true)
  }

  rec.onresult = (event) => {
    let interim = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0]?.transcript?.trim() || ''
      if (!text) continue
      if (event.results[i].isFinal) {
        onFinal?.(text)
      } else {
        interim += (interim ? ' ' : '') + text
      }
    }
    if (interim) onSpeech?.()
    onInterim?.(interim)
  }

  rec.onerror = (event) => {
    const code = event.error || 'mic-error'
    if (code === 'no-speech') return
    wantActive = false
    onError?.(code === 'network' ? 'Brave bloquea Web Speech en la nube; activa Whisper local.' : code)
  }

  rec.onend = () => {
    active = false
    if (wantActive) {
      setTimeout(() => {
        if (wantActive && !active) {
          try {
            rec.start()
          } catch {
            wantActive = false
            onStateChange?.(false)
          }
        }
      }, 150)
      return
    }
    ended?.()
    onStateChange?.(false)
  }

  return {
    start() {
      wantActive = true
      if (!active) rec.start()
    },
    /** Resolves after the recogniser has handed over its last result. */
    stop() {
      wantActive = false
      onStateChange?.(false)
      if (!active) return Promise.resolve()
      return new Promise((resolve) => {
        ended = resolve
        setTimeout(resolve, 1500)
        rec.stop()
      })
    },
    isActive: () => active,
  }
}

export async function createMicSession(opts = {}) {
  try {
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(5000) })
    const data = res.ok ? await res.json() : {}
    if (data?.whisperReady) {
      return createWhisperMicSession({ ...opts, lang: (opts.lang || 'es').slice(0, 2) })
    }
  } catch {
    // Fall back cleanly.
  }
  return createBrowserSpeechSession(opts)
}

/** Call audio cannot use the browser speech recognizer: it only listens to the microphone. */
export async function createCallSession(capture, opts = {}) {
  try {
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(5000) })
    if (!res.ok || !(await res.json()).whisperReady) throw new Error('Inicia Whisper para escuchar la llamada.')
    return createWhisperMicSession({ ...opts, lang: (opts.lang || 'es').slice(0, 2), getStream: () => capture.stream, releaseStream: capture.close })
  } catch (error) {
    capture.close()
    throw error
  }
}
