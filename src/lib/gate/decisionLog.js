/**
 * Keeps this session's gate decisions in memory so they can be downloaded, corrected by hand
 * and used as training data (schema read by ml/train_gate_colab.ipynb). Nothing leaves the
 * browser unless the user clicks export.
 */
export function toRecord(decision, signals) {
  return {
    scene_text: signals.sceneText || '',
    text: signals.text,
    pause_ms: Math.round(signals.pauseMs || 0),
    ms_since_update: Number.isFinite(signals.msSinceUpdate) ? Math.round(signals.msSinceUpdate) : null,
    has_scene: Boolean(signals.hasScene),
    label: decision.action,
  }
}

export function createDecisionLog({ limit = 2000 } = {}) {
  let records = []
  return {
    add(decision, signals) {
      records = [...records, toRecord(decision, signals)].slice(-limit)
      return records.length
    },
    toJsonl: () => records.map((r) => JSON.stringify(r)).join('\n') + '\n',
    download() {
      const url = URL.createObjectURL(new Blob([this.toJsonl()], { type: 'application/jsonl' }))
      const link = Object.assign(document.createElement('a'), { href: url, download: 'outdraw_sessions.jsonl' })
      link.click()
      URL.revokeObjectURL(url)
    },
  }
}
