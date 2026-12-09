/**
 * Browser speech + simulated session harness for Outdraw.
 * Keeps audio capture decoupled from the board so Discord voice bots, WebSocket relays,
 * or live browser mics feed the same transcript buffer.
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

export function createMicSession({ lang = 'es-ES', onInterim, onFinal, onError, onStateChange } = {}) {
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  if (!SR) {
    onError?.('SpeechRecognition is not supported in this browser.')
    return null
  }

  const rec = new SR()
  rec.lang = lang
  rec.continuous = true
  rec.interimResults = true

  let active = false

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
    onInterim?.(interim)
  }

  rec.onerror = (event) => {
    onError?.(event.error || 'mic-error')
  }

  rec.onend = () => {
    active = false
    onStateChange?.(false)
  }

  return {
    start() {
      if (!active) rec.start()
    },
    stop() {
      if (active) rec.stop()
    },
    isActive: () => active,
  }
}
