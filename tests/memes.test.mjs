import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { MEME_PACKS, MEME_TEMPLATES, getTemplate, matchMeme, rankMemes } from '../server/memes.js'
import { lintVoice } from '../server/genzVoice.js'
import { countLines, fitFontSize, scoreVotes, slotStyle } from '../src/lib/memes/layout.js'

const publicFile = (path) => new URL(`../public${path}`, import.meta.url)

test('every template has a local file, a license and a pack', () => {
  const packs = new Set(MEME_PACKS.map((p) => p.id))
  assert.ok(MEME_TEMPLATES.length >= 16)
  assert.equal(new Set(MEME_TEMPLATES.map((t) => t.id)).size, MEME_TEMPLATES.length, 'ids are unique')
  for (const t of MEME_TEMPLATES) {
    assert.ok(existsSync(publicFile(t.file)), `${t.id}: missing ${t.file}`)
    assert.ok(packs.has(t.pack), `${t.id}: unknown pack ${t.pack}`)
    assert.match(t.credit.license, /^(CC0|Public domain|Original drawing)$/, `${t.id}: license`)
    if (t.credit.license !== 'Original drawing') assert.match(t.credit.url, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
  }
  for (const pack of packs) assert.ok(MEME_TEMPLATES.some((t) => t.pack === pack), `pack ${pack} is empty`)
})

test('slots stay inside the image and examples fill every slot on voice', () => {
  for (const t of MEME_TEMPLATES) {
    for (const s of t.slots) {
      assert.ok(s.x >= 0 && s.y >= 0 && s.x + s.w <= 100 && s.y + s.h <= 100, `${t.id}: slot out of bounds`)
      assert.ok(['left', 'center', 'right'].includes(s.align), `${t.id}: align`)
      assert.equal(typeof s.rot, 'number')
      assert.ok(s.hint)
    }
    for (const lang of ['en', 'es']) {
      assert.equal(t.example[lang].length, t.slots.length, `${t.id}: ${lang} example count`)
      for (const line of t.example[lang]) assert.deepEqual(lintVoice(line), [], `${t.id}: ${line}`)
    }
  }
})

test('JPEG dimensions in the bank match the files', () => {
  for (const t of MEME_TEMPLATES.filter((m) => m.file.endsWith('.jpg'))) {
    const buf = readFileSync(publicFile(t.file))
    let i = 2
    while (i < buf.length) {
      const marker = buf[i + 1]
      if (marker >= 0xc0 && marker <= 0xc3) break
      i += 2 + buf.readUInt16BE(i + 2)
    }
    assert.deepEqual([buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)], [t.width, t.height], t.id)
  }
})

test('lexical matching works without the embedding model, in both languages', async () => {
  const cases = [
    ['we are going to deploy on friday', 'delaware-deploy'],
    ['vamos a desplegar el viernes', 'delaware-deploy'],
    ['the whole class is chaos and nobody listening to the teacher', 'village-school'],
    ['hard decision, two buttons and i am sweating', 'two-buttons'],
  ]
  for (const [query, expected] of cases) {
    const [best] = await rankMemes(query, { k: 1, embedder: null })
    assert.equal(best.template.id, expected, query)
    assert.equal(best.method, 'lexical')
  }
})

test('an explicit id wins and a themed pack restricts the search', async () => {
  const byId = await matchMeme({ templateId: 'yes-no', query: 'deploy friday', embedder: null })
  assert.equal(byId.template.id, 'yes-no')
  assert.equal(byId.method, 'id')
  const gaming = await rankMemes('deploy on friday', { pack: 'gaming', k: 10, embedder: null })
  assert.ok(gaming.every((r) => r.template.pack === 'gaming'))
  assert.equal(getTemplate('nope'), null)
})

test('every bank example fits its box without clipping', () => {
  for (const t of MEME_TEMPLATES) {
    for (const lang of ['en', 'es']) {
      t.slots.forEach((slot, i) => {
        const text = t.example[lang][i]
        const size = fitFontSize(text, slot, t.width, t.height)
        const lines = countLines(text, Math.floor((slot.w * 0.97 - 0.9 * size) / (size * 0.56)))
        const boxHeight = slot.h * (t.height / t.width)
        assert.ok(lines * size * 1.15 <= boxHeight, `${t.id}/${lang}: "${text}" needs ${lines} lines`)
      })
    }
  }
})

test('slot geometry and Make It Meme style scoring', () => {
  assert.deepEqual(slotStyle({ x: 10, y: 20, w: 50, h: 15, rot: -3, align: 'left' }), {
    left: '10%',
    top: '20%',
    width: '50%',
    height: '15%',
    transform: 'rotate(-3deg)',
    textAlign: 'left',
  })
  const slot = { x: 0, y: 0, w: 100, h: 18 }
  assert.ok(fitFontSize('short', slot, 800, 600) > fitFontSize('a much longer caption '.repeat(6), slot, 800, 600))
  assert.equal(countLines('one two three', 7), 2)
  assert.equal(countLines('unbreakable', 5), Infinity)

  assert.equal(scoreVotes({}), 0)
  assert.equal(scoreVotes({ up: 4 }), 1000)
  assert.equal(scoreVotes({ up: 1, meh: 1 }), 500)
  assert.equal(scoreVotes({ down: 3 }), -1000)
})
