import React from 'react'
import { createRoot } from 'react-dom/client'
import '@excalidraw/excalidraw/index.css'

if (typeof window !== 'undefined' && !window.EXCALIDRAW_ASSET_PATH) {
  window.EXCALIDRAW_ASSET_PATH = '/'
}

let sdkPromise = null
function loadSdk() {
  sdkPromise ??= Promise.all([
    import('@excalidraw/excalidraw'),
    import('@excalidraw/mermaid-to-excalidraw'),
  ]).then(([excali, mermaid]) => ({
    Excalidraw: excali.Excalidraw,
    MainMenu: excali.MainMenu,
    convertToExcalidrawElements: excali.convertToExcalidrawElements,
    CaptureUpdateAction: excali.CaptureUpdateAction,
    parseMermaidToExcalidraw: mermaid.parseMermaidToExcalidraw,
  }))
  return sdkPromise
}

/**
 * Compute clean grid positions so an LLM-described node/edge graph renders without overlap.
 */
export function buildGraphSkeletons(nodes = [], edges = [], direction = 'LR') {
  const list = Array.isArray(nodes) ? nodes : []
  if (!list.length) return []

  const isRow = direction !== 'TB'
  const cols = isRow ? Math.min(3, list.length) : 1
  const gapX = 96
  const gapY = 82

  const posById = new Map()
  const skeletons = []

  list.forEach((raw, idx) => {
    const id = String(raw?.id || `n${idx}`)
    const shapeType =
      raw?.kind === 'ellipse' ? 'ellipse' : raw?.kind === 'diamond' ? 'diamond' : 'rectangle'
    const boxW = shapeType === 'diamond' ? 264 : shapeType === 'ellipse' ? 248 : 210
    const boxH = shapeType === 'diamond' ? 128 : shapeType === 'ellipse' ? 92 : 78
    const col = isRow ? idx % cols : 0
    const row = isRow ? Math.floor(idx / cols) : idx
    const x = col * (264 + gapX) + (264 - boxW) / 2
    const y = row * (128 + gapY) + (128 - boxH) / 2
    posById.set(id, { id, x, y, width: boxW, height: boxH, col, row })

    const text = [raw?.label, raw?.sublabel].filter(Boolean).join('\n') || id

    skeletons.push({
      id,
      type: shapeType,
      x,
      y,
      width: boxW,
      height: boxH,
      roundness: shapeType === 'rectangle' ? { type: 3 } : null,
      strokeWidth: 2,
      roughness: 1,
      backgroundColor: raw?.tone || 'transparent',
      fillStyle: raw?.tone ? 'hachure' : 'solid',
      label: {
        text,
        fontSize: 15,
      },
    })
  })

  ;(Array.isArray(edges) ? edges : []).forEach((edge, i) => {
    const start = posById.get(String(edge?.from || ''))
    const end = posById.get(String(edge?.to || ''))
    if (!start || !end) return

    const pad = 6
    let startX
    let startY
    let endX
    let endY
    let points

    if (isRow && start.row === end.row && end.col > start.col) {
      startX = start.x + start.width + pad
      startY = start.y + start.height / 2
      endX = end.x - pad
      endY = end.y + end.height / 2
      points = [
        [0, 0],
        [endX - startX, endY - startY],
      ]
    } else if (isRow && start.row === end.row && end.col < start.col) {
      // Loop-back arc under boxes so backward arrows never cut through middle nodes.
      startX = start.x + start.width / 2
      startY = start.y + start.height + pad
      endX = end.x + end.width / 2
      endY = end.y + end.height + pad
      const dx = endX - startX
      points = [
        [0, 0],
        [dx / 2, 68],
        [dx, endY - startY],
      ]
    } else if (!isRow && end.row > start.row) {
      startX = start.x + start.width / 2
      startY = start.y + start.height + pad
      endX = end.x + end.width / 2
      endY = end.y - pad
      points = [
        [0, 0],
        [endX - startX, endY - startY],
      ]
    } else {
      startX = start.x + start.width / 2
      startY = start.y - pad
      endX = end.x + end.width / 2
      endY = end.y - pad
      const dx = endX - startX
      points = [
        [0, 0],
        [dx / 2, -54],
        [dx, endY - startY],
      ]
    }

    skeletons.push({
      id: `edge_${i}`,
      type: 'arrow',
      x: startX,
      y: startY,
      width: Math.abs(endX - startX) || 1,
      height: Math.abs(endY - startY) || 1,
      roundness: { type: 2 },
      strokeWidth: 2,
      roughness: 1,
      label: edge?.label ? { text: String(edge.label), fontSize: 13 } : undefined,
      points,
    })
  })

  return skeletons
}

// About 24 Excalifont characters of 15px fit on a line of a 240px note.
const noteHeight = (text) => Math.max(98, Math.ceil(String(text).length / 24) * 20 + 38)

export function buildNoteSkeletons(points = []) {
  const list = (Array.isArray(points) ? points : []).filter(Boolean)
  const cols = Math.min(2, Math.max(1, list.length))
  let y = 0
  return list.map((text, idx) => {
    const col = idx % cols
    // Every note in a row takes the tallest height, so long ones never overlap the next row.
    const height = Math.max(...list.slice(idx - col, idx - col + cols).map(noteHeight))
    const top = y
    if (col === cols - 1) y += height + 26
    return {
      id: `note_${idx}`,
      type: 'rectangle',
      x: col * 270,
      y: top,
      width: 240,
      height,
      roundness: { type: 3 },
      strokeWidth: 2,
      roughness: 1,
      label: { text: String(text), fontSize: 15 },
    }
  })
}

// Transparent so the sketch sits straight on the page. Excalidraw's dark theme inverts the
// canvas, so a dark background colour here would come out light.
const BOARD_BACKGROUND = 'transparent'

export async function mountExcalidraw(container, initialOptions) {
  const sdk = await loadSdk()
  const root = createRoot(container)
  let apiRef = null
  let destroyed = false
  let sceneRevision = 0

  let current = { ...initialOptions }

  // Excalidraw sizes boxes by measuring text when elements are created. If its handwriting font
  // has not arrived yet it measures the narrower fallback and the real glyphs overflow.
  async function loadSketchFont(text) {
    try {
      await document.fonts.load('15px Excalifont', text)
    } catch {
      // Worst case the labels are measured with the fallback font.
    }
  }

  async function resolveElements(opts) {
    await loadSketchFont([opts.mermaid, ...(opts.skeletons || []).map((s) => s.label?.text)].join(' '))
    if (opts.mermaid && typeof opts.mermaid === 'string' && opts.mermaid.trim()) {
      try {
        const parsed = await sdk.parseMermaidToExcalidraw(opts.mermaid)
        const els = sdk.convertToExcalidrawElements(parsed.elements || [])
        if (els.length) return els
      } catch {
        // Streaming or incomplete mermaid falls back gracefully until complete.
      }
    }
    if (opts.skeletons?.length) {
      return sdk.convertToExcalidrawElements(opts.skeletons)
    }
    return []
  }

  function fitViewport(elements) {
    if (!apiRef || destroyed || !elements?.length) return
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!apiRef || destroyed) return
        apiRef.scrollToContent(elements, {
          fitToViewport: true,
          viewportZoomFactor: 0.84,
          animate: false,
        })
      })
    })
  }

  const sceneSignature = (opts) =>
    JSON.stringify({ mermaid: opts?.mermaid || '', skeletons: opts?.skeletons || [] })

  let initialElements = await resolveElements(current)
  let appliedSignature = sceneSignature(current)
  if (destroyed) {
    root.unmount()
    return { async update() {}, destroy() {} }
  }

  function renderTree() {
    if (destroyed) return
    const { Excalidraw, MainMenu } = sdk
    const theme = current.theme === 'dark' ? 'dark' : 'light'
    root.render(
      React.createElement(
        Excalidraw,
        {
          initialData: {
            elements: initialElements,
            appState: { viewBackgroundColor: BOARD_BACKGROUND },
            scrollToContent: true,
          },
          theme,
          viewModeEnabled: !current.editable,
          zenModeEnabled: true,
          gridModeEnabled: false,
          UIOptions: {
            canvasActions: {
              changeViewBackgroundColor: false,
              clearCanvas: false,
              loadScene: false,
              saveToActiveFile: false,
              export: false,
              saveAsImage: false,
              toggleTheme: false,
            },
            tools: { image: false },
          },
          excalidrawAPI: (api) => {
            if (!api) return
            const firstAttach = apiRef !== api
            apiRef = api
            if (firstAttach) {
              // The model may have streamed more while Excalidraw was starting up, and those
              // updates had no API to land on. Apply whatever is current now.
              setTimeout(applyScene, 40)
            }
          },
        },
        React.createElement(MainMenu, null),
      ),
    )
  }

  async function applyScene() {
    if (!apiRef || destroyed) return
    const rev = ++sceneRevision
    const elements = await resolveElements(current)
    if (destroyed || rev !== sceneRevision || !apiRef) return
    initialElements = elements
    apiRef.updateScene({
      elements,
      appState: {
        viewBackgroundColor: BOARD_BACKGROUND,
      },
      captureUpdate: sdk.CaptureUpdateAction.NEVER,
    })
    fitViewport(elements)
  }

  renderTree()

  return {
    async update(nextOptions) {
      const merged = { ...current, ...nextOptions }
      const nextSignature = sceneSignature(merged)
      const sceneChanged = nextSignature !== appliedSignature
      current = merged
      renderTree()
      if (sceneChanged) {
        appliedSignature = nextSignature
        await applyScene()
      }
    },
    destroy() {
      destroyed = true
      apiRef = null
      root.unmount()
    },
  }
}
