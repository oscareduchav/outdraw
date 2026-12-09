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
