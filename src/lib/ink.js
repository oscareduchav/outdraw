import { ref } from 'vue'
import { setDiagramInk } from 'elastic-ui'

const KEY = 'outdraw.ink'

function readSaved() {
  try {
    return localStorage.getItem(KEY) === 'on'
  } catch {
    return false
  }
}

export const inkOn = ref(readSaved())
setDiagramInk(inkOn.value)

export function setInkOn(value) {
  inkOn.value = !!value
  setDiagramInk(inkOn.value)
  try {
    if (inkOn.value) localStorage.setItem(KEY, 'on')
    else localStorage.removeItem(KEY)
  } catch {
    // Ignore blocked storage.
  }
}
