/**
 * Plain-node checks for the Conventions tab: the shipped reader against the real
 * documents, plus the table parser copied verbatim from client.js (the client
 * bundle cannot be imported, so the algorithm is replicated here).
 *
 * Run: node test/check.mjs
 */
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { displayHome, readDocument, resolveHome } from '../doc-reader.js'

let failures = 0
function check(label, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => console.log(`ok   ${label}`))
    .catch((error) => {
      failures += 1
      console.log(`FAIL ${label}: ${error && error.message}`)
    })
}

//#region table parser (mirrors client.js)
function splitRow(line) {
  const body = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  const cells = []
  let current = ''
  for (let index = 0; index < body.length; index += 1) {
    const char = body[index]
    if (char === '\\' && body[index + 1] === '|') {
      current += '|'
      index += 1
      continue
    }
    if (char === '|') {
      cells.push(current.trim())
      current = ''
      continue
    }
    current += char
  }
  cells.push(current.trim())
  return cells
}
function isSeparator(line) {
  return /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(line) && line.includes('-')
}
function parseTables(text) {
  const lines = text.split(/\r?\n/)
  const tables = []
  let index = 0
  while (index < lines.length) {
    if (lines[index].trim().startsWith('|') && index + 1 < lines.length && isSeparator(lines[index + 1])) {
      const header = splitRow(lines[index])
      const rows = []
      let cursor = index + 2
      while (cursor < lines.length && lines[cursor].trim().startsWith('|')) {
        rows.push(splitRow(lines[cursor]))
        cursor += 1
      }
      tables.push({ header, rows })
      index = cursor
      continue
    }
    index += 1
  }
  return tables
}
//#endregion

const home = resolveHome()
console.log(`home=${home}`)

await check('AGENTS.md reads as UTF-8 on LF with its symbolic path', async () => {
  const doc = await readDocument('agents', home)
  // The document is user data: assert self-consistency, not a frozen size.
  assert.ok(doc.bytes > 0)
  assert.equal(doc.bytes, Buffer.byteLength(doc.text, 'utf8'))
  assert.equal(doc.eol, 'lf')
  assert.equal(doc.displayPath, '~/.dsh/AGENTS.md')
  assert.ok(doc.text.includes('## 1. 先查处方再执行'), 'expected the first convention heading')
  assert.ok(doc.text.startsWith('# 全局工作约定'))
})

await check('command-recipes.md reads as UTF-8 with a byte count that matches the text', async () => {
  const doc = await readDocument('recipes', home)
  assert.ok(doc.bytes > 0)
  assert.equal(doc.bytes, Buffer.byteLength(doc.text, 'utf8'))
  assert.equal(doc.eol, 'lf')
  assert.ok(doc.text.includes('| 要做的事 |'))
})

await check('the recipe table parses with escaped pipes intact', async () => {
  const doc = await readDocument('recipes', home)
  const tables = parseTables(doc.text)
  assert.equal(tables.length, 1)
  assert.deepEqual(tables[0].header, ['要做的事', '可抄的命令 / 做法', '别用（反例）', '验证'])
  // The table is user data and grows over time; assert the shape, not a row count.
  assert.ok(tables[0].rows.length >= 16, `expected at least 16 recipe rows, got ${tables[0].rows.length}`)
  const asarRow = tables[0].rows.find((row) => row[0].includes('ASAR'))
  assert.ok(asarRow, 'expected a row about reading ASAR files')
  assert.ok(asarRow[1].includes('read'), 'the ASAR recipe names the read tool')
  const pipeRow = tables[0].rows.find((row) => row[2].includes('Select-Object'))
  assert.ok(pipeRow, 'expected the row that escapes a pipe in its counter-example column')
  assert.ok(pipeRow[2].includes('| Select-Object'), 'the escaped pipe must survive as a literal pipe')
  assert.ok(tables[0].rows.every((row) => row.length === 4), 'every row keeps four cells')
})

await check('an unknown document key is rejected', async () => {
  await assert.rejects(readDocument('secrets', home), (error) => error.code === 'E_DOC_KIND')
})

await check('a missing document reports E_DOC_MISSING', async () => {
  const empty = await mkdtemp(join(tmpdir(), 'dat-'))
  await assert.rejects(readDocument('agents', empty), (error) => error.code === 'E_DOC_MISSING')
})

await check('an oversized document reports E_DOC_TOO_LARGE instead of truncating', async () => {
  const big = await mkdtemp(join(tmpdir(), 'dat-'))
  await writeFile(join(big, 'AGENTS.md'), 'x'.repeat(600 * 1024), 'utf8')
  await assert.rejects(readDocument('agents', big), (error) => error.code === 'E_DOC_TOO_LARGE')
})

await check('CRLF documents report the crlf line ending', async () => {
  const crlf = await mkdtemp(join(tmpdir(), 'dat-'))
  await writeFile(join(crlf, 'AGENTS.md'), 'a\r\nb\r\n', 'utf8')
  const doc = await readDocument('agents', crlf)
  assert.equal(doc.eol, 'crlf')
})

await check('a non-default home is displayed symbolically', async () => {
  const other = await mkdtemp(join(tmpdir(), 'dat-'))
  assert.equal(displayHome(other), '$DSH_HOME')
  const doc = await readDocument('agents', other).catch((error) => error)
  assert.equal(doc.code, 'E_DOC_MISSING')
})

// Regression: the client's UI view keys must map onto the Host's document
// whitelist. A view key that reaches the wire unchanged is rejected by the
// reader with E_DOC_KIND, which renders as "读取失败" in the panel — the exact
// defect that shipped once, and which the host-only checks above cannot see
// because the client bundle is not importable.
await check('every client view key maps to a Host document kind', async () => {
  const clientSource = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const mapMatch = clientSource.match(/const DOC_KIND = \{([^}]*)\}/)
  assert.ok(mapMatch, 'client.js must declare the DOC_KIND view→kind map')
  const mapped = new Map(
    [...mapMatch[1].matchAll(/(\w+):\s*'([\w-]+)'/g)].map((match) => [match[1], match[2]]),
  )
  const viewKeys = [...new Set([...clientSource.matchAll(/load\('([\w-]+)'\)/g)].map((m) => m[1]))]
  assert.ok(viewKeys.length > 0, 'client.js must call load() with view keys')
  const unmapped = viewKeys.filter((key) => !mapped.has(key))
  assert.deepEqual(unmapped, [], `view keys missing from DOC_KIND: ${unmapped.join(', ')}`)
  const readerSource = await readFile(new URL('../doc-reader.js', import.meta.url), 'utf8')
  const known = new Set(
    [...readerSource.matchAll(/^\s{2}([\w-]+): Object\.freeze\(/gm)].map((m) => m[1]),
  )
  const unknown = [...mapped.values()].filter((kind) => !known.has(kind))
  assert.deepEqual(unknown, [], `DOC_KIND targets the reader rejects: ${unknown.join(', ')}`)
})

// The panel renders Markdown, so the parser is the risky part: it runs on user
// files and must never let document text become markup. The pure region is
// extracted from the (unimportable) browser bundle and exercised directly.
await check('the Markdown parser handles the real AGENTS.md', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const region = source.match(/\/\/#region markdown parse([\s\S]*?)\/\/#endregion/)
  assert.ok(region, 'client.js must keep the pure `markdown parse` region')
  const pure = new Function(`${region[1]}\nreturn { parseMarkdown, parseInline, splitRow }`)()
  const text = await readFile(join(home, 'AGENTS.md'), 'utf8')
  const blocks = pure.parseMarkdown(text)
  assert.ok(blocks.length > 8, `expected many blocks, got ${blocks.length}`)
  const headings = blocks.filter((block) => block.type === 'heading')
  assert.ok(
    headings.some((block) => block.level === 1),
    'the document title must parse as a level-1 heading',
  )
  assert.ok(
    blocks.some((block) => block.type === 'olist' && block.items.length >= 3),
    'the numbered rule list must parse as an ordered list',
  )
  assert.ok(
    blocks.some((block) => block.type === 'quote'),
    'the leading blockquote must parse as a quote',
  )
  assert.ok(
    blocks.some((block) => block.type === 'ulist'),
    'the bullet lists must parse as unordered lists',
  )
})

await check('the Markdown parser keeps inline spans and tables', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const region = source.match(/\/\/#region markdown parse([\s\S]*?)\/\/#endregion/)
  const pure = new Function(`${region[1]}\nreturn { parseMarkdown, parseInline }`)()
  const spans = pure.parseInline('**粗** 和 `code` 与 [链接](https://example.com)')
  assert.deepEqual(
    spans.map((span) => span.type),
    ['strong', 'text', 'code', 'text', 'link'],
    `unexpected span types: ${spans.map((span) => span.type).join(',')}`,
  )
  assert.equal(spans[4].href, 'https://example.com')
  const table = pure.parseMarkdown('| 要做的事 | 命令 |\n|---|---|\n| a \\| b | `x` |\n')
  assert.equal(table.length, 1)
  assert.equal(table[0].type, 'table')
  assert.equal(table[0].header.length, 2)
  assert.equal(table[0].rows[0][0][0].value, 'a | b', 'escaped pipes must survive')
})

await check('the client never assigns HTML', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  assert.ok(!/innerHTML\s*=/.test(source), 'innerHTML assignment found in client.js')
  assert.ok(!/dangerouslySetInnerHTML/.test(source), 'dangerouslySetInnerHTML found in client.js')
})

console.log(failures === 0 ? '\nall checks passed' : `\n${failures} check(s) failed`)
process.exit(failures === 0 ? 0 : 1)
