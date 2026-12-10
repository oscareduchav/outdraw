import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { genzBlocks, pickFormat } from '../server/fallbackGenz.js'
import { lintVoice } from '../server/genzVoice.js'
import { generateFallbackOpenUI } from '../server/fallbackOpenUI.js'
import { hasBingo } from '../src/lib/bingo.js'
import { loadPackLibrary, parseProblems } from './helpers/library.mjs'

let lib
before(async () => {
  lib = await loadPackLibrary()
})
after(() => lib?.close())

// One utterance per format, in both languages.
const CASES = {
  bingo: ['hacemos un bingo de la clase', 'let us do a bingo for this lecture'],
  receipt: ['hazme un resumen de lo que llevamos', 'give me a recap of what we covered'],
  iceberg: ['vamos a ver git por dentro', 'let us look at git under the hood'],
  starter: ['el típico estudiante de primero', 'the typical first year student'],
  matrix: ['ponlo en una matriz de dos ejes', 'put it on a matrix with two axes'],
  deploy: ['desplegamos hoy viernes a las once', 'we are going to deploy on friday night'],
  thread: ['el bot se pilla cuando hablan a la vez', 'the bot freezes when we talk at once'],
  tiers: ['compara el modelo pequeño contra el grande', 'compare the small model versus the large one'],
  study: ['mañana tengo el examen y no he abierto el temario', 'my exam is tomorrow and i have not opened the syllabus'],
  dialog: ['ojo que esto borra la base de datos', 'careful this drops the whole database'],
}

const COMPONENT = {
  bingo: 'BingoCard',
  receipt: 'ThermalReceipt',
  iceberg: 'IcebergChart',
  starter: 'StarterPack',
  matrix: 'AlignmentMatrix',
  deploy: 'MemeCard',
  thread: 'DmThreadCard',
  tiers: 'TierList',
  study: 'VibeCheck',
  dialog: 'RetroDialog',
}

test('each format is reachable in ES and EN, parses, and stays on voice', () => {
  const bundle = lib.getBoardLibrary(['genz'], { stub: true })
  for (const [format, [es, en]] of Object.entries(CASES)) {
    for (const [lang, text] of [['es', es], ['en', en]]) {
      assert.equal(pickFormat(text), format, `${lang}: ${text}`)
      const code = generateFallbackOpenUI({ text, packs: ['genz'] })
      assert.match(code, new RegExp(`${COMPONENT[format]}\\(`), code)
      assert.deepEqual(parseProblems(bundle, code), [], code)
      const copy = [...code.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1])
      // Ids and enum values are code, not copy.
      for (const line of copy.filter((c) => !/^([SABCDF]|confirm|alert|log|left|right)$/.test(c))) {
        assert.deepEqual(lintVoice(line), [], `${format}/${lang}: ${line}`)
      }
    }
  }
})

test('copy follows the speaker language', () => {
  const es = genzBlocks({ text: 'desplegamos hoy viernes', lang: 'es' }).lines.join('\n')
  const en = genzBlocks({ text: 'we deploy on friday', lang: 'en' }).lines.join('\n')
  assert.match(es, /desplegamos hoy/)
  assert.match(en, /are we shipping today/)
})

test('with no matching format a meme quotes the speaker', () => {
  const { lines } = genzBlocks({ text: 'the purple elephant hums softly', lang: 'en' })
  assert.match(lines[0], /MemeCard\("tabby-stare", \["\\"the purple elephant hums softly\\""\]\)/)
})

test('voice lint rejects the old parody register', () => {
  assert.ok(lintVoice('PILAS PUESTAS').length)
  assert.ok(lintVoice('no cap this is fire').length)
  assert.ok(lintVoice('TRAP CARD').length)
  assert.ok(lintVoice('let us gooo!').length)
  assert.deepEqual(lintVoice('the demo is in ten minutes. nothing compiles'), [])
  assert.deepEqual(lintVoice('la API sigue caída, como ayer'), [])
})

test('bingo detects rows, columns and diagonals', () => {
  assert.equal(hasBingo(new Set([3, 4, 5]), 3), true)
  assert.equal(hasBingo(new Set([1, 4, 7]), 3), true)
  assert.equal(hasBingo(new Set([2, 4, 6]), 3), true)
  assert.equal(hasBingo(new Set([0, 5, 10, 15]), 4), true)
  assert.equal(hasBingo(new Set([0, 1, 5]), 3), false)
})
