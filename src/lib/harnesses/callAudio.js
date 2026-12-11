/** Capture one browser tab or screen plus the host's microphone, without playing either back. */
export async function captureCallAudio({
  mediaDevices = globalThis.navigator?.mediaDevices,
  AudioContextImpl = globalThis.AudioContext,
  onEnded = () => {},
} = {}) {
  if (!mediaDevices?.getDisplayMedia || !mediaDevices?.getUserMedia || !AudioContextImpl) {
    throw new Error('Este navegador no permite capturar el audio de la llamada.')
  }
  let display
  let mic
  let audioContext
  let closed = false
  const close = () => {
    if (closed) return
    closed = true
    display?.getTracks().forEach((track) => track.stop())
    mic?.getTracks().forEach((track) => track.stop())
    audioContext?.close().catch(() => {})
  }
  try {
    // Must run in the click handler's activation, before any asynchronous health check.
    display = await mediaDevices.getDisplayMedia({ video: true, audio: true, systemAudio: 'include' })
    if (!display.getAudioTracks().length) throw new Error('Selecciona la pestaña de la llamada y activa compartir audio.')
    mic = await mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    if (display.getTracks().some((track) => track.readyState === 'ended')) throw new Error('Se ha detenido el audio de la llamada.')
    audioContext = new AudioContextImpl()
    const output = audioContext.createMediaStreamDestination()
    audioContext.createMediaStreamSource(display).connect(output)
    audioContext.createMediaStreamSource(mic).connect(output)
    await audioContext.resume()
    for (const track of [...display.getVideoTracks(), ...display.getAudioTracks()]) {
      track.addEventListener('ended', () => { if (!closed) onEnded() }, { once: true })
    }
    return { stream: output.stream, close }
  } catch (error) {
    close()
    throw error
  }
}
