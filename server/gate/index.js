/**
 * Collects the signals (topic similarity, optional trained head) and applies the policy.
 * Stateless: the caller sends what it knows about the current scene on every request.
 */
import { getEmbedder, cosine } from './embedder.js'
import { getTrainedHead } from './trainedHead.js'
import { decide } from './policy.js'
import { contentWords } from '../text.js'

const num = (v, fallback) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : fallback)

export function createGate({ embedder = getEmbedder, trainedHead = getTrainedHead } = {}) {
  return {
    async evaluate(request = {}) {
      const started = performance.now()
      const text = String(request.text || '').slice(-2000)
      const sceneText = String(request.sceneText || '').slice(-1200)
      const signals = {
        text,
        sceneText,
        cadence: request.cadence,
        pauseMs: num(request.pauseMs, 0),
        hasScene: Boolean(request.hasScene ?? sceneText),
        msSinceUpdate: num(request.msSinceUpdate, Infinity),
        msSinceScene: num(request.msSinceScene, Infinity),
        turnProbability: num(request.turnProbability, null),
      }

      let similarity = null
      let head = null
      // Only run models when there is enough speech for their answer to mean something.
      if (signals.hasScene && sceneText && contentWords(text).length >= 7) {
        const model = await embedder()
        if (model) similarity = cosine(await model.embed(sceneText), await model.embed(text))
      }
      if (contentWords(text).length) {
        const classifier = await trainedHead()
        if (classifier) head = await classifier.predict(signals)
      }

      return {
        ...decide({ ...signals, similarity, head }),
        signals: { similarity, head, turnProbability: signals.turnProbability },
        ms: Math.round(performance.now() - started),
      }
    },
  }
}
