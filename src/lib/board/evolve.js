/**
 * Block-level merging of OpenUI Lang boards.
 *
 * While the model rewrites a scene, a block on screen is only replaced once its new version
 * has arrived whole; new blocks are added as they come and nothing is removed until the answer
 * is complete. `finalizeBoard` applies the same rule to the finished answer, so a broken block
 * costs that block and never the board.
 *
 * `mergeStatements` from OpenUI is not enough here: it drops every statement the new `root`
 * does not mention yet, which blanks the board as soon as the first line streams in.
 */
import { autoClose, mergeStatements, parseExpression, split, tokenize, walkAST } from '@openuidev/lang-core'

const IDENT = /^[A-Za-z_]\w*$/
// Token types from OpenUI's lexer.
const T_COLON = 8
const T_IDENT = 16
const T_TYPE = 17

/** Drops code fences and comment lines, leaving multi-line strings alone. */
function cleanSource(source) {
  let quote = ''
  let fenced = false
  let closedFence = false
  return String(source || '')
    .split('\n')
    .map((line) => {
      if (closedFence) return ''
      if (!quote && /^\s*```/.test(line)) {
        if (fenced) closedFence = true
        else fenced = true
        return ''
      }
      if (!quote && /^\s*#/.test(line)) return ''
      for (let i = 0; i < line.length; i++) {
        const c = line[i]
        if (quote) {
          if (c === '\\') i++
          else if (c === quote) quote = ''
        } else if (c === '/' && line[i + 1] === '/') return line.slice(0, i)
        else if (c === '"' || c === "'") quote = c
      }
      return line
    })
    .join('\n')
}

function parseStatements(source) {
  const text = cleanSource(source)
  return split(tokenize(text)).map((s) => ({
    id: s.id,
    raw: text.slice(s.start, s.end).trim(),
    ast: parseExpression(s.tokens),
  }))
}

/** Statements that have fully arrived: followed by a line break, with every bracket closed. */
function completeStatements(partial) {
  const arrived = String(partial || '').slice(0, String(partial || '').lastIndexOf('\n') + 1)
  const statements = parseStatements(arrived)
  if (statements.length && autoClose(cleanSource(arrived)).wasIncomplete) statements.pop()
  return statements
}

/** Source of the complete statements in a stream that may have been cut anywhere. */
export function completeSource(partial) {
  return completeStatements(partial)
    .map((s) => s.raw)
    .join('\n')
}

/** Splits the first array literal in a statement into the source of each item. */
function arrayItems(raw) {
  const items = []
  let depth = 0
  let quote = ''
  let current = ''
  for (let i = raw.indexOf('['); i >= 0 && i < raw.length; i++) {
    const c = raw[i]
    if (quote) {
      current += c
      if (c === '\\') current += raw[++i] ?? ''
      else if (c === quote) quote = ''
      continue
    }
    if (c === '"' || c === "'") quote = c
    if (c === '[' || c === '(' || c === '{') {
      if (depth++ === 0) continue
    } else if (c === ']' || c === ')' || c === '}') {
      if (--depth === 0) break
    } else if (c === ',' && depth === 1) {
      items.push(current)
      current = ''
      continue
    }
    current += c
  }
  items.push(current)
  return items.map((item) => item.trim()).filter(Boolean)
}

function refsOf(ast) {
  const refs = new Set()
  walkAST(ast, (node) => {
    if (node.k === 'Ref' || node.k === 'RuntimeRef') refs.add(node.n)
  })
  return refs
}

/**
 * The top-level blocks of a program, each with every statement it needs. `fallback` supplies
 * statements the program refers to but does not repeat (a model patching the previous board).
 */
function readBlocks(statements, fallback = new Map()) {
  const table = new Map(statements.map((s) => [s.id, s]))
  const root = table.get('root')
  if (root?.ast.k !== 'Comp') return []

  const [first] = root.ast.args
  const list = first?.k === 'Ref' ? (table.get(first.n) ?? fallback.get(first.n)) : root
  if (!list) return []

  return arrayItems(list.raw).map((item, index) => {
    const defs = new Map()
    let name = item
    let borrowed = false
    let missing = false
    const queue = []
    if (IDENT.test(item)) queue.push(item)
    else {
      name = `inline${index + 1}`
      const [statement] = parseStatements(`${name} = ${item}`)
      if (statement) {
        defs.set(name, statement)
        queue.push(...refsOf(statement.ast))
      }
    }
    while (queue.length) {
      const id = queue.pop()
      if (defs.has(id)) continue
      const statement = table.get(id) ?? fallback.get(id)
      if (!statement) {
        missing = true
        continue
      }
      borrowed ||= !table.has(id)
      defs.set(id, statement)
      queue.push(...refsOf(statement.ast))
    }
    const ast = defs.get(name)?.ast
    return { name, type: ast?.k === 'Comp' ? ast.name : null, defs, missing, borrowed }
  })
}

function renameIdentifiers(raw, names) {
  const tokens = tokenize(raw)
  let out = raw
  for (let i = tokens.length - 1; i >= 0; i--) {
    const { t, v, start } = tokens[i]
    // `{label: "a"}` is an object key, not a reference to a statement called `label`.
    if ((t !== T_IDENT && t !== T_TYPE) || !names.has(v) || tokens[i + 1]?.t === T_COLON) continue
    out = out.slice(0, start) + names.get(v) + out.slice(start + v.length)
  }
  return out
}

/** Writes blocks back as one program, renaming statements that two blocks define differently. */
function compose(blocks) {
  const taken = new Map()
  const rootNames = new Array(blocks.length)
  // New blocks keep their names; retained ones are renamed if they collide.
  const order = [...blocks.keys()].sort((a, b) => Number(!!blocks[a].retained) - Number(!!blocks[b].retained))

  for (const index of order) {
    const block = blocks[index]
    const names = new Map()
    let changed = true
    while (changed) {
      changed = false
      for (const [id, statement] of block.defs) {
        if (names.has(id)) continue
        const clash = id === 'root' || (taken.has(id) && taken.get(id) !== renameIdentifiers(statement.raw, names))
        if (!clash) continue
        let n = 2
        while (taken.has(`${id}_${n}`) || block.defs.has(`${id}_${n}`)) n++
        names.set(id, `${id}_${n}`)
        changed = true
      }
    }
    for (const [id, statement] of block.defs) taken.set(names.get(id) ?? id, renameIdentifiers(statement.raw, names))
    rootNames[index] = names.get(block.name) ?? block.name
  }
  return [`root = Board([${rootNames.join(', ')}])`, ...taken.values()].join('\n')
}

/** Does the block draw at all, and does it draw everything it was written to draw? */
function inspect(parser, block) {
  if (!block.defs.has(block.name)) return { renders: false, clean: false }
  const { root, meta } = parser.parse(compose([block]))
  const renders = Boolean(root?.props?.blocks?.[0])
  const clean =
    renders && !block.missing && !meta.unresolved.length && meta.errors.every((e) => e.code === 'excess-args')
  return { renders, clean }
}

/** Pairs new blocks with the ones they rewrite: same name and component first, then same component. */
function matchBlocks(before, after) {
  const matches = new Map()
  const used = new Set()
  const rules = [(a, b) => a.name === b.name && a.type === b.type, (a, b) => a.type === b.type]
  for (const same of rules) {
    after.forEach((block, i) => {
      if (matches.has(i) || !block.type) return
      const j = before.findIndex((old, k) => !used.has(k) && same(old, block))
      if (j < 0) return
      matches.set(i, j)
      used.add(j)
    })
  }
  return matches
}

/** What to show while the model is still rewriting `previous`. */
export function previewEvolution(previous, partial, parser) {
  const before = readBlocks(parseStatements(previous))
  if (!before.length) return partial
  const after = readBlocks(completeStatements(partial))
  const matches = matchBlocks(before, after)
  const slots = before.map((block, key) => ({ key, block: { ...block, retained: true } }))
  let cursor = 0
  let changed = false

  after.forEach((block, i) => {
    const { renders, clean } = inspect(parser, block)
    if (matches.has(i)) {
      const at = slots.findIndex((s) => s.key === matches.get(i))
      if (clean) {
        slots[at].block = block
        changed = true
      }
      cursor = at + 1
    } else if (renders) {
      slots.splice(cursor++, 0, { key: null, block })
      changed = true
    }
  })
  return changed ? compose(slots.map((s) => s.block)) : previous
}

/**
 * Checks a finished answer against the board it would replace.
 * `ok: false` means nothing usable arrived and the caller should keep `previous`.
 * `degraded: true` means parts of the answer were unusable and were left out or kept as before.
 */
export function finalizeBoard(previous, answer, parser) {
  const rejected = { ok: false, code: previous || '', degraded: true }
  const oldStatements = parseStatements(previous)
  const before = readBlocks(oldStatements)

  let source = cleanSource(answer).trim()
  const truncated = autoClose(source).wasIncomplete
  let statements = parseStatements(source)
  if (truncated) statements.pop() // The cut-off statement is not trustworthy.
  if (!statements.length) return rejected

  // Some models send only the statements they changed.
  if (!statements.some((s) => s.id === 'root')) {
    if (!before.length) return rejected
    source = mergeStatements(previous, statements.map((s) => s.raw).join('\n'))
    statements = parseStatements(source)
    const text = (list) => list.map((s) => s.raw).join('\n')
    if (text(statements) === text(oldStatements)) return rejected
  }

  const after = readBlocks(statements, new Map(oldStatements.map((s) => [s.id, s])))
  const matches = matchBlocks(before, after)
  const chosen = []
  let fresh = 0
  let dropped = false
  let degraded = truncated

  after.forEach((block, i) => {
    const { renders, clean } = inspect(parser, block)
    const old = before[matches.get(i)]
    if (!clean) degraded = true
    if (old && truncated && block.borrowed) {
      chosen.push({ ...old, retained: true })
    } else if (clean || (!old && renders)) {
      chosen.push(block)
      // In a cut-off answer, a block taken from the previous board is not news.
      if (!(truncated && block.borrowed)) fresh++
    } else if (old) {
      chosen.push({ ...old, retained: true })
    } else {
      dropped = true
    }
  })
  if (!fresh) return rejected

  // A block that never arrived cannot be matched, so keep whatever it might have replaced.
  if (dropped) {
    const used = new Set(matches.values())
    chosen.push(...before.filter((_, j) => !used.has(j)).map((block) => ({ ...block, retained: true })))
  }
  const verbatim = !degraded && !after.some((block) => block.borrowed)
  return { ok: true, code: verbatim ? source : compose(chosen), degraded }
}
