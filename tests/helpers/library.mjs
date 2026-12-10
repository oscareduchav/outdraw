/**
 * Loads the real OpenUI pack library (which imports .vue files) in Node through Vite SSR, so
 * tests validate generated OpenUI Lang with the same parser the browser uses.
 */
import { createServer } from 'vite'

export async function loadPackLibrary() {
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    logLevel: 'silent',
  })
  const packs = await vite.ssrLoadModule('/src/lib/openui/packs/index.js')
  return { getBoardLibrary: packs.getBoardLibrary, close: () => vite.close() }
}

/** Parse errors and dangling references for a piece of OpenUI Lang. */
export function parseProblems(bundle, code) {
  const result = bundle.parser.parse(code)
  const problems = [
    ...result.meta.errors.map((e) => `${e.component}: ${e.message}`),
    ...result.meta.unresolved.map((id) => `unresolved: ${id}`),
  ]
  if (result.root?.typeName !== 'Board') problems.push('root is not a Board')
  return problems
}
