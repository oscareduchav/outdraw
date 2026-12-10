/**
 * The Layer-2 decision: given what has been said since the board last changed, should it
 * WAIT, EVOLVE the current scene or open a NEW_SCENE? Pure function of its signals, so the
 * models stay optional: each one only sharpens a signal the rules can already approximate.
 */
import { cadenceProfile } from './cadence.js'
import { contentWords, hasTopicShiftCue, looksUnfinished } from '../text.js'

function isMidSentence(text, turnProbability) {
  const textUnfinished = looksUnfinished(text)
  if (turnProbability == null) return textUnfinished
  // Audio prosody is the better judge, but a clip ending on "porque" needs real confidence.
  return textUnfinished ? turnProbability < 0.75 : turnProbability < 0.3
}

export function decide({
  text = '',
  cadence = 'medium',
  pauseMs = 0,
  hasScene = false,
  msSinceUpdate = Infinity,
  msSinceScene = Infinity,
  turnProbability = null,
  similarity = null,
  head = null,
} = {}) {
  const profile = cadenceProfile(cadence)
  const content = contentWords(text).length
  const cue = hasTopicShiftCue(text)
  const wait = (reason) => ({ action: 'WAIT', reason })

  if (content === 0) return wait('filler')

  const forced = pauseMs >= profile.maxWaitMs || content >= profile.maxBufferWords
  // A trailing "y además de" is not worth a board update even after a long silence.
  if (forced && content < 4) return wait('too-little')

  if (!forced) {
    if (isMidSentence(text, turnProbability)) return wait('mid-sentence')
    // A confident end-of-turn from the audio model does not need a long silence too.
    if (pauseMs < profile.minPauseMs && !(turnProbability >= 0.85)) return wait('short-pause')
    if (content < profile.minWords && !cue) return wait('not-enough')
    if (hasScene && msSinceUpdate < profile.minIntervalMs && !cue) return wait('cooldown')
    if (head && head.WAIT >= 0.8) return wait('model')
  }

  if (!hasScene) return { action: 'NEW_SCENE', reason: 'first-scene' }
  if (cue && content >= 4) return { action: 'NEW_SCENE', reason: 'topic-cue' }
  if (head && head.NEW_SCENE >= 0.6) return { action: 'NEW_SCENE', reason: 'model' }

  // A scene that just opened has little text to compare against, so demand a clearer break.
  const threshold = profile.shiftThreshold - (msSinceScene < profile.minIntervalMs * 3 ? 0.04 : 0)
  // With a trained head, similarity alone only splits when the head does not disagree.
  const headObjects = head && head.EVOLVE >= 0.7
  if (similarity != null && content >= 7 && similarity < threshold && !headObjects) {
    return { action: 'NEW_SCENE', reason: 'topic-shift' }
  }

  return { action: 'EVOLVE', reason: forced ? 'flush' : 'same-topic' }
}
