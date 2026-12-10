import { readFileSync } from 'node:fs'

export const SESSIONS = JSON.parse(readFileSync(new URL('../fixtures/sessions.json', import.meta.url), 'utf8'))

/** Replays a transcript through the gate, keeping the same state the browser keeps. */
export async function replay(gate, session) {
  let clock = 0
  let updatedAt = null
  let openedAt = null
  let sceneText = ''
  let buffer = []
  const results = []

  for (const step of session.steps) {
    clock += step.after
    if (step.text) buffer.push(step.text)
    const text = buffer.join(' ')
    const decision = await gate.evaluate({
      text,
      sceneText,
      hasScene: updatedAt !== null,
      cadence: session.cadence,
      pauseMs: step.pauseMs,
      msSinceUpdate: updatedAt === null ? null : clock - updatedAt,
      msSinceScene: openedAt === null ? null : clock - openedAt,
    })
    results.push({ step, ...decision })
    if (decision.action === 'WAIT') continue
    sceneText = decision.action === 'NEW_SCENE' ? text : `${sceneText} ${text}`.slice(-1200)
    updatedAt = clock
    if (decision.action === 'NEW_SCENE') openedAt = clock
    buffer = []
  }
  return results
}
