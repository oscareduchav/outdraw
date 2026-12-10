let langModulePromise = null

export async function loadBoardEngine(packIds) {
  langModulePromise ??= Promise.all([import('@openuidev/vue-lang'), import('./packs/index.js')])
  const [lang, packs] = await langModulePromise
  const bundle = packs.getBoardLibrary(packIds)
  return {
    Renderer: lang.Renderer,
    bundle,
  }
}

/** The same libraries as a checker: merges streaming answers and rejects ones that cannot draw. */
export async function loadBoardCompiler(packIds) {
  const [{ bundle }, evolve] = await Promise.all([loadBoardEngine(packIds), import('../board/evolve.js')])
  return {
    preview: (previous, partial) => evolve.previewEvolution(previous, partial, bundle.parser),
    finalize: (previous, answer) => evolve.finalizeBoard(previous, answer, bundle.parser),
    complete: evolve.completeSource,
  }
}
