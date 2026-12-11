/** Capture one browser tab or screen plus the host's microphone, without playing either back. */
export async function captureCallAudio({
  mediaDevices = globalThis.navigator?.mediaDevices,
  AudioContextImpl = globalThis.AudioContext,
  onEnded = () => {},
  signal,
} = {}) {
  if (!mediaDevices?.getDisplayMedia || !mediaDevices?.getUserMedia || !AudioContextImpl) {
    throw new Error('Este navegador no permite capturar el audio de la llamada.')
  }
  let display
  let mic
  let audioContext
  let output
  let closed = false
  let resolveClosed
  const closedPromise = new Promise((resolve) => { resolveClosed = resolve })
  const close = () => {
    if (closed) return
    closed = true
    resolveClosed()
    signal?.removeEventListener('abort', close)
    display?.getTracks().forEach((track) => track.stop())
    mic?.getTracks().forEach((track) => track.stop())
    output?.stream?.getTracks?.().forEach((track) => track.stop())
    audioContext?.close().catch(() => {})
  }
  signal?.addEventListener('abort', close, { once: true })
  const watch = (tracks) => tracks.forEach((track) => track.addEventListener('ended', () => {
    if (!closed) {
      onEnded()
      close()
    }
  }, { once: true }))
  try {
    signal?.throwIfAborted()
    // Must run in the click handler's activation, before any asynchronous health check.
    display = await mediaDevices.getDisplayMedia({ video: true, audio: true, systemAudio: 'include' })
    if (closed) {
      display.getTracks().forEach((track) => track.stop())
      throw new Error('Call capture stopped')
    }
    if (!display.getAudioTracks().length) throw new Error('Selecciona la pestaña de la llamada y activa compartir audio.')
    watch([...display.getVideoTracks(), ...display.getAudioTracks()])
    mic = await mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    if (closed) {
      mic.getTracks().forEach((track) => track.stop())
      throw new Error('Call capture stopped')
    }
    watch(mic.getTracks())
    if (display.getTracks().some((track) => track.readyState === 'ended')) throw new Error('Se ha detenido el audio de la llamada.')
    audioContext = new AudioContextImpl()
    output = audioContext.createMediaStreamDestination()
    audioContext.createMediaStreamSource(display).connect(output)
    audioContext.createMediaStreamSource(mic).connect(output)
    await Promise.race([audioContext.resume(), closedPromise])
    if (closed || [...display.getTracks(), ...mic.getTracks()].some((track) => track.readyState === 'ended')) throw new Error('Se ha detenido el audio de la llamada.')
    return { stream: output.stream, close }
  } catch (error) {
    close()
    throw error
  }
}
