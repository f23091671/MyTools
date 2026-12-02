/**
 * Client half of the Conventions tab: registers the "Conventions" tab in the
 * Plugins page and renders the two read-only sub-views.
 *
 * Hand-written browser artifact: `id` must equal the package name, React comes
 * from the browser module table, and zod (when present) from the same table.
 *
 * @module @local/dsh-agents-tab/client
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-agents-tab',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    /** Dictionary namespace owned by this plugin. */
    const NS = 'settings.agentsTab'
    /** Plugin name: matches the package name and the graph row id. */
    const name = 'dsh-agents-tab'
    /** Services this tab reads; `remote.agentsTab` appears once the contribution mounts. */
    const inject = ['slots', 'locale', 'remote']

    //#region dictionaries
    const zh = {
      tab: '规范',
      'viewConventions': '全局约定',
      'viewRecipes': '命令处方',
      'reload': '重新加载',
      'copy': '复制',
      'copied': '已复制',
      'copyFailed': '复制失败，请手动选择',
      'bytesUnit': '字节',
      'updated': '最后修改',
      'lineEndings': '行尾',
      'eolLf': 'LF',
      'eolCrlf': 'CRLF',
      'readOnly': '只读',
      loading: '读取中…',
      'errorTitle': '读取失败',
      'retry': '重试',
      'filterPlaceholder': '按关键字过滤处方…',
      'noMatch': '没有匹配的行',
      'noTables': '这个文件里没有 Markdown 表格',
      'colActions': '',
      'emptyFile': '文件是空的',
      'rendered': '渲染',
      'source': '原文',
      'viewMode': '显示方式',
    }
    const en = {
      tab: 'Conventions',
      'viewConventions': 'Global conventions',
      'viewRecipes': 'Command recipes',
      'reload': 'Reload',
      'copy': 'Copy',
      'copied': 'Copied',
      'copyFailed': 'Copy failed — select the text instead',
      'bytesUnit': 'bytes',
      'updated': 'Updated',
      'lineEndings': 'Line endings',
      'eolLf': 'LF',
      'eolCrlf': 'CRLF',
      'readOnly': 'Read-only',
      loading: 'Reading…',
      'errorTitle': 'Read failed',
      'retry': 'Retry',
      'filterPlaceholder': 'Filter recipes by keyword…',
      'noMatch': 'No matching rows',
      'noTables': 'This file has no Markdown table',
      'colActions': '',
      'emptyFile': 'The file is empty',
      'rendered': 'Rendered',
      'source': 'Source',
      'viewMode': 'View',
    }
    //#endregion

    //#region wire (client face — mirrors wire.js)
    let zod
    try {
      const mod = require('zod')
      zod = (mod && mod.z) || (mod && mod.default) || mod
    } catch {
      zod = undefined
    }

    function permissiveSchema() {
      const schema = {
        parse: (value) => value,
        safeParse: (value) => ({ success: true, data: value }),
      }
      schema.optional = () => schema
      schema.nullable = () => schema
      schema.nonoptional = () => schema
      return schema
    }

    function strictCodec(typeSymbol, build) {
      const schema = zod === undefined ? permissiveSchema() : build(zod)
      return Object.freeze({ mode: 'strict', typeSymbol, create: () => schema })
    }

    const KIND_CODEC = strictCodec('dsh-agents-tab/types#DocKind', (z) => z.string())
    const DOC_CODEC = strictCodec('dsh-agents-tab/types#Doc', (z) =>
      z.object({
        kind: z.string(),
        path: z.string(),
        displayPath: z.string(),
        exists: z.boolean(),
        bytes: z.number().int(),
        mtimeMs: z.number(),
        eol: z.string(),
        text: z.string(),
      }),
    )

    const READ_DOC_DESCRIPTOR = Object.freeze({
      id: 'dsh-agents-tab#agentsTab/readDoc',
      service: 'agentsTab',
      namespace: 'agentsTab',
      method: 'readDoc',
      invocation: Object.freeze({ kind: 'direct' }),
      parameters: Object.freeze([
        Object.freeze({ name: 'kind', wire: 'kind', source: 'json', codec: KIND_CODEC }),
      ]),
      result: DOC_CODEC,
    })

    const AGENTS_TAB_REMOTE = Object.freeze({
      package: '@local/dsh-agents-tab',
      descriptors: Object.freeze([READ_DOC_DESCRIPTOR]),
    })
    //#endregion

    //#region styles
    let liveInstalls = 0

    /** Install the scoped stylesheet once and release it with the last mount. */
    function installStyles() {
      let disposed = false
      liveInstalls += 1
      let element = document.querySelector('style[data-dsh-agents-tab]')
      if (element === null) {
        element = document.createElement('style')
        element.dataset.dshAgentsTab = ''
        element.textContent = CSS
        document.head.append(element)
      }
      return () => {
        if (disposed) return
        disposed = true
        liveInstalls -= 1
        if (liveInstalls <= 0) {
          liveInstalls = 0
          element && element.remove()
        }
      }
    }

    const CSS = `
[data-dsh-agents-tab] {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  color: var(--dsw-alias-label-primary);
}
[data-dsh-agents-tab] .dat-segmented {
  display: inline-flex;
  padding: 2px;
  gap: 2px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2);
  align-self: flex-start;
}
[data-dsh-agents-tab] .dat-seg {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  padding: 4px 12px;
  border-radius: 6px;
  cursor: pointer;
}
[data-dsh-agents-tab] .dat-seg:hover { color: var(--dsw-alias-label-primary); }
[data-dsh-agents-tab] .dat-seg[aria-pressed="true"] {
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1);
}
[data-dsh-agents-tab] .dat-panel { display: flex; flex-direction: column; gap: 8px; min-height: 0; }
[data-dsh-agents-tab] .dat-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
[data-dsh-agents-tab] .dat-path {
  font-family: var(--dsw-alias-font-mono, ui-monospace, monospace);
  color: var(--dsw-alias-label-primary);
  word-break: break-all;
}
[data-dsh-agents-tab] .dat-dot { opacity: 0.4; }
[data-dsh-agents-tab] .dat-btn {
  appearance: none;
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  padding: 3px 10px;
  border-radius: 6px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}
[data-dsh-agents-tab] .dat-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); }
[data-dsh-agents-tab] .dat-btn:disabled { opacity: 0.55; cursor: default; }
[data-dsh-agents-tab] .dat-spacer { flex: 1 1 auto; }
[data-dsh-agents-tab] .dat-pre {
  margin: 0;
  padding: 12px 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  font-family: var(--dsw-alias-font-mono, ui-monospace, monospace);
  font-size: 12.5px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
  overflow: auto;
  max-height: 60vh;
}
[data-dsh-agents-tab] .dat-input {
  font: inherit;
  font-size: 13px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  width: 100%;
  box-sizing: border-box;
}
[data-dsh-agents-tab] .dat-input:focus { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -1px; }
[data-dsh-agents-tab] .dat-table-wrap {
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  overflow: auto;
  max-height: 60vh;
  background: var(--dsw-alias-bg-layer-1);
}
[data-dsh-agents-tab] table.dat-table {
  border-collapse: collapse;
  width: 100%;
  font-size: 12.5px;
  line-height: 1.55;
}
[data-dsh-agents-tab] .dat-table th,
[data-dsh-agents-tab] .dat-table td {
  text-align: left;
  vertical-align: top;
  padding: 7px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
[data-dsh-agents-tab] .dat-table th {
  position: sticky;
  top: 0;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-weight: 600;
  white-space: nowrap;
}
[data-dsh-agents-tab] .dat-table tr:last-child td { border-bottom: 0; }
[data-dsh-agents-tab] .dat-table td.dat-clip { width: 1%; white-space: nowrap; }
[data-dsh-agents-tab] .dat-code {
  font-family: var(--dsw-alias-font-mono, ui-monospace, monospace);
  color: var(--dsw-alias-label-primary);
  word-break: break-word;
}
[data-dsh-agents-tab] mark {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 28%, transparent);
  color: inherit;
  border-radius: 3px;
  padding: 0 1px;
}
[data-dsh-agents-tab] .dat-error {
  border: 1px solid var(--dsw-alias-state-error-primary);
  border-radius: 8px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
}
[data-dsh-agents-tab] .dat-error-title { color: var(--dsw-alias-state-error-primary); font-weight: 600; }
[data-dsh-agents-tab] .dat-error-body {
  font-family: var(--dsw-alias-font-mono, ui-monospace, monospace);
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-word;
}
[data-dsh-agents-tab] .dat-muted { color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
[data-dsh-agents-tab] .dat-skeleton {
  height: 12px;
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2);
  animation: dat-pulse 1.2s ease-in-out infinite;
}
@keyframes dat-pulse { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
[data-dsh-agents-tab] .dat-md {
  padding: 14px 18px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  font-size: 13px;
  line-height: 1.7;
  overflow: auto;
  max-height: 62vh;
}
[data-dsh-agents-tab] .dat-md-heading { margin: 18px 0 8px; line-height: 1.35; font-weight: 600; }
[data-dsh-agents-tab] .dat-md-heading:first-child { margin-top: 0; }
[data-dsh-agents-tab] h1.dat-md-heading { font-size: 19px; }
[data-dsh-agents-tab] h2.dat-md-heading { font-size: 16px; }
[data-dsh-agents-tab] h3.dat-md-heading { font-size: 14.5px; }
[data-dsh-agents-tab] h4.dat-md-heading,
[data-dsh-agents-tab] h5.dat-md-heading,
[data-dsh-agents-tab] h6.dat-md-heading { font-size: 13px; }
[data-dsh-agents-tab] .dat-md-p { margin: 8px 0; }
[data-dsh-agents-tab] .dat-md-list { margin: 8px 0; padding-left: 22px; }
[data-dsh-agents-tab] .dat-md-list li { margin: 3px 0; }
[data-dsh-agents-tab] .dat-md-code {
  font-family: var(--dsw-alias-font-mono, ui-monospace, monospace);
  font-size: 12px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-2);
}
[data-dsh-agents-tab] .dat-md-pre {
  margin: 10px 0;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2);
  font-family: var(--dsw-alias-font-mono, ui-monospace, monospace);
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  overflow: auto;
}
[data-dsh-agents-tab] .dat-md-quote {
  margin: 10px 0;
  padding: 2px 12px;
  border-left: 3px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
}
[data-dsh-agents-tab] .dat-md-hr {
  margin: 14px 0;
  border: 0;
  border-top: 1px solid var(--dsw-alias-border-l1);
}
[data-dsh-agents-tab] .dat-md-table {
  border-collapse: collapse;
  margin: 10px 0;
  font-size: 12.5px;
  width: 100%;
}
[data-dsh-agents-tab] .dat-md-table th,
[data-dsh-agents-tab] .dat-md-table td {
  border: 1px solid var(--dsw-alias-border-l1);
  padding: 5px 8px;
  text-align: left;
  vertical-align: top;
}
[data-dsh-agents-tab] .dat-md-table th { background: var(--dsw-alias-bg-layer-2); font-weight: 600; }
[data-dsh-agents-tab] .dat-md a { color: var(--dsw-alias-brand-primary); }
`
    //#endregion

    //#region markdown parse
    // Pure text → block list. No React and no DOM here: the renderer lives
    // below, and test/check.mjs extracts this region verbatim to test it.
    /** Split one GFM table row, honouring `\|` escapes inside cells. */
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

    /** True for the `|---|:--:|` separator row of a GFM table. */
    function isSeparator(line) {
      return /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(line) && line.includes('-')
    }

    /** Inline spans of one line: `code`, **strong**, *em*, [text](https). */
    function parseInline(text) {
      const spans = []
      let rest = text
      const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*)|(\[[^\]]+\]\((https?:\/\/[^)\s]+)\))/
      while (rest.length > 0) {
        const match = pattern.exec(rest)
        if (match === null) {
          spans.push({ type: 'text', value: rest })
          break
        }
        if (match.index > 0) spans.push({ type: 'text', value: rest.slice(0, match.index) })
        const token = match[0]
        if (token.startsWith('`')) {
          spans.push({ type: 'code', value: token.slice(1, -1) })
        } else if (token.startsWith('**')) {
          spans.push({ type: 'strong', value: token.slice(2, -2) })
        } else if (token.startsWith('*')) {
          spans.push({ type: 'em', value: token.slice(1, -1) })
        } else {
          const link = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/.exec(token)
          spans.push({ type: 'link', value: link[1], href: link[2] })
        }
        rest = rest.slice(match.index + token.length)
      }
      return spans
    }

    /** True when a line starts a block that must interrupt a paragraph. */
    function isBlockStart(line) {
      return (
        /^\s*```/.test(line) ||
        /^#{1,6}\s/.test(line) ||
        /^\s*>\s?/.test(line) ||
        /^\s*[-*+]\s+/.test(line) ||
        /^\s*\d+\.\s+/.test(line) ||
        line.trim().startsWith('|')
      )
    }

    /** Parse Markdown into blocks the renderer can turn into elements. */
    function parseMarkdown(text) {
      const lines = text.split(/\r?\n/)
      const blocks = []
      let index = 0
      while (index < lines.length) {
        const line = lines[index]
        if (line.trim() === '') {
          index += 1
          continue
        }
        const fence = /^\s*```(\S*)\s*$/.exec(line)
        if (fence !== null) {
          const body = []
          index += 1
          while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) {
            body.push(lines[index])
            index += 1
          }
          index += 1
          blocks.push({ type: 'code', lang: fence[1], value: body.join('\n') })
          continue
        }
        const heading = /^(#{1,6})\s+(.*)$/.exec(line)
        if (heading !== null) {
          blocks.push({ type: 'heading', level: heading[1].length, spans: parseInline(heading[2].trim()) })
          index += 1
          continue
        }
        if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
          blocks.push({ type: 'hr' })
          index += 1
          continue
        }
        if (/^\s*>\s?/.test(line)) {
          const body = []
          while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
            body.push(lines[index].replace(/^\s*>\s?/, ''))
            index += 1
          }
          blocks.push({ type: 'quote', spans: parseInline(body.join(' ')) })
          continue
        }
        if (line.trim().startsWith('|') && index + 1 < lines.length && isSeparator(lines[index + 1])) {
          const header = splitRow(line).map(parseInline)
          const rows = []
          index += 2
          while (index < lines.length && lines[index].trim().startsWith('|')) {
            rows.push(splitRow(lines[index]).map(parseInline))
            index += 1
          }
          blocks.push({ type: 'table', header, rows })
          continue
        }
        if (/^\s*\d+\.\s+/.test(line)) {
          const items = []
          while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index])) {
            items.push(parseInline(lines[index].replace(/^\s*\d+\.\s+/, '')))
            index += 1
          }
          blocks.push({ type: 'olist', items })
          continue
        }
        if (/^\s*[-*+]\s+/.test(line)) {
          const items = []
          while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) {
            items.push(parseInline(lines[index].replace(/^\s*[-*+]\s+/, '')))
            index += 1
          }
          blocks.push({ type: 'ulist', items })
          continue
        }
        const paragraph = [line.trim()]
        index += 1
        while (index < lines.length && lines[index].trim() !== '' && !isBlockStart(lines[index])) {
          paragraph.push(lines[index].trim())
          index += 1
        }
        blocks.push({ type: 'paragraph', spans: parseInline(paragraph.join(' ')) })
      }
      return blocks
    }
    //#endregion

    //#region markdown tables

    /** Every GFM table in the document, in order. */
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

    /** Wrap every occurrence of `query` in a highlight element. */
    function highlight(text, query) {
      if (!query) return text
      const haystack = text.toLowerCase()
      const needle = query.toLowerCase()
      const at = haystack.indexOf(needle)
      if (at < 0) return text
      return [
        text.slice(0, at),
        h('mark', { key: 'm' }, text.slice(at, at + query.length)),
        text.slice(at + query.length),
      ]
    }
    //#endregion

    /** Render one inline span list to React children. */
    function renderSpans(spans) {
      return spans.map((span, index) => {
        if (span.type === 'text') return span.value
        if (span.type === 'code') return h('code', { key: index, className: 'dat-md-code' }, span.value)
        if (span.type === 'strong') return h('strong', { key: index }, span.value)
        if (span.type === 'em') return h('em', { key: index }, span.value)
        return h(
          'a',
          { key: index, href: span.href, target: '_blank', rel: 'noreferrer noopener' },
          span.value,
        )
      })
    }

    /**
     * Render parsed Markdown blocks. Elements only — this module never assigns
     * HTML, so document text cannot inject markup no matter what it contains.
     */
    function renderMarkdown(blocks) {
      return blocks.map((block, index) => {
        switch (block.type) {
          case 'heading':
            return h(
              'h' + block.level,
              { key: index, className: 'dat-md-heading' },
              renderSpans(block.spans),
            )
          case 'paragraph':
            return h('p', { key: index, className: 'dat-md-p' }, renderSpans(block.spans))
          case 'code':
            return h(
              'pre',
              { key: index, className: 'dat-md-pre' },
              h('code', null, block.value),
            )
          case 'quote':
            return h('blockquote', { key: index, className: 'dat-md-quote' }, renderSpans(block.spans))
          case 'hr':
            return h('hr', { key: index, className: 'dat-md-hr' })
          case 'ulist':
            return h(
              'ul',
              { key: index, className: 'dat-md-list' },
              block.items.map((item, itemIndex) => h('li', { key: itemIndex }, renderSpans(item))),
            )
          case 'olist':
            return h(
              'ol',
              { key: index, className: 'dat-md-list' },
              block.items.map((item, itemIndex) => h('li', { key: itemIndex }, renderSpans(item))),
            )
          case 'table':
            return h(
              'table',
              { key: index, className: 'dat-md-table' },
              h(
                'thead',
                null,
                h(
                  'tr',
                  null,
                  block.header.map((cell, cellIndex) =>
                    h('th', { key: cellIndex }, renderSpans(cell)),
                  ),
                ),
              ),
              h(
                'tbody',
                null,
                block.rows.map((row, rowIndex) =>
                  h(
                    'tr',
                    { key: rowIndex },
                    row.map((cell, cellIndex) =>
                      h('td', { key: cellIndex }, renderSpans(cell)),
                    ),
                  ),
                ),
              ),
            )
          default:
            return null
        }
      })
    }

    /** Clipboard write with a selection fallback for older webviews. */
    async function copyText(text) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch {
        // fall through to the selection fallback
      }
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.append(area)
        area.select()
        const done = document.execCommand('copy')
        area.remove()
        return done === true
      } catch {
        return false
      }
    }

    /** Format one epoch-ms value for the status row. */
    function formatTime(ms) {
      try {
        return new Date(ms).toLocaleString()
      } catch {
        return String(ms)
      }
    }

    /** Status row shared by both sub-views. */
    function StatusBar(props) {
      const { tr, doc, loading, onReload } = props
      const parts = []
      if (doc) {
        parts.push(h('span', { className: 'dat-path', key: 'path' }, doc.displayPath))
        parts.push(h('span', { className: 'dat-dot', key: 'dot1' }, '·'))
        parts.push(h('span', { key: 'bytes' }, `${doc.bytes} ${tr('bytesUnit')}`))
        parts.push(h('span', { className: 'dat-dot', key: 'dot2' }, '·'))
        parts.push(h('span', { key: 'mtime' }, `${tr('updated')} ${formatTime(doc.mtimeMs)}`))
        parts.push(h('span', { className: 'dat-dot', key: 'dot3' }, '·'))
        parts.push(
          h('span', { key: 'eol' }, `${tr('lineEndings')} ${tr(doc.eol === 'crlf' ? 'eolCrlf' : 'eolLf')}`),
        )
        parts.push(h('span', { className: 'dat-dot', key: 'dot4' }, '·'))
        parts.push(h('span', { key: 'ro' }, tr('readOnly')))
      }
      return h(
        'div',
        { className: 'dat-bar' },
        parts,
        h('span', { className: 'dat-spacer' }),
        h(
          'button',
          { type: 'button', className: 'dat-btn', onClick: onReload, disabled: loading === true },
          tr('reload'),
        ),
      )
    }

    /** One failure, rendered with its code so it is never swallowed. */
    function ErrorBox(props) {
      const { tr, message, onRetry } = props
      return h(
        'div',
        { className: 'dat-error', role: 'alert' },
        h('div', { className: 'dat-error-title' }, tr('errorTitle')),
        h('div', { className: 'dat-error-body' }, message),
        h(
          'div',
          null,
          h('button', { type: 'button', className: 'dat-btn', onClick: onRetry }, tr('retry')),
        ),
      )
    }

    /** Loading placeholder sized like the content it replaces. */
    function Skeleton() {
      return h(
        'div',
        { className: 'dat-panel' },
        h('div', { className: 'dat-skeleton', style: { width: '38%' } }),
        h('div', { className: 'dat-skeleton', style: { width: '92%' } }),
        h('div', { className: 'dat-skeleton', style: { width: '84%' } }),
        h('div', { className: 'dat-skeleton', style: { width: '88%' } }),
      )
    }

    /** The Conventions tab. */
    function AgentsTab(props) {
      const t = props.t
      const readDoc = props.readDoc
      const tr = useCallback(
        (key) => {
          try {
            const value = t(key)
            return value === undefined || value === null || value === '' ? key : value
          } catch {
            return key
          }
        },
        [t],
      )

      const [view, setView] = useState('conventions')
      const [state, setState] = useState({
        conventions: { status: 'idle', doc: null, message: '' },
        recipes: { status: 'idle', doc: null, message: '' },
      })
      const [query, setQuery] = useState('')
      const [raw, setRaw] = useState(false)
      const [copiedRow, setCopiedRow] = useState(-1)
      const [copyFailed, setCopyFailed] = useState(false)
      const inflight = useRef({})

      // View keys are UI-local; the wire only accepts the Host's document
      // whitelist ('agents' | 'recipes'). Keep the two vocabularies apart so a
      // renamed view can never turn into an unknown document kind.
      const DOC_KIND = { conventions: 'agents', recipes: 'recipes' }

      const load = useCallback(
        (kind) => {
          if (inflight.current[kind]) return
          inflight.current[kind] = true
          setState((prev) => ({ ...prev, [kind]: { status: 'loading', doc: prev[kind].doc, message: '' } }))
          Promise.resolve()
            .then(() => readDoc(DOC_KIND[kind] || kind))
            .then((doc) => {
              setState((prev) => ({ ...prev, [kind]: { status: 'ready', doc, message: '' } }))
            })
            .catch((error) => {
              setState((prev) => ({
                ...prev,
                [kind]: { status: 'error', doc: null, message: String((error && error.message) || error) },
              }))
            })
            .then(() => {
              inflight.current[kind] = false
            })
        },
        [readDoc],
      )

      useEffect(() => {
        if (state[view].status === 'idle') load(view)
      }, [view, state, load])

      const tables = useMemo(() => {
        const doc = state.recipes.doc
        return doc && typeof doc.text === 'string' ? parseTables(doc.text) : []
      }, [state.recipes.doc])

      const conventionBlocks = useMemo(() => {
        const doc = state.conventions.doc
        return doc && typeof doc.text === 'string' ? parseMarkdown(doc.text) : []
      }, [state.conventions.doc])

      const needle = query.trim()
      const filtered = useMemo(() => {
        if (!needle) return tables
        const lower = needle.toLowerCase()
        return tables
          .map((table) => ({
            header: table.header,
            rows: table.rows.filter((row) => row.some((cell) => cell.toLowerCase().includes(lower))),
          }))
          .filter((table) => table.rows.length > 0)
      }, [tables, needle])

      const onCopy = useCallback(async (index, text) => {
        if (!text) return
        const ok = await copyText(text)
        if (ok) {
          setCopiedRow(index)
          setCopyFailed(false)
          setTimeout(() => setCopiedRow((current) => (current === index ? -1 : current)), 1600)
        } else {
          setCopiedRow(-1)
          setCopyFailed(true)
        }
      }, [])

      const segmented = h(
        'div',
        { className: 'dat-segmented', role: 'group' },
        [['conventions', 'viewConventions'], ['recipes', 'viewRecipes']].map(([key, labelKey]) =>
          h(
            'button',
            {
              key,
              type: 'button',
              className: 'dat-seg',
              'aria-pressed': view === key ? 'true' : 'false',
              onClick: () => setView(key),
            },
            tr(labelKey),
          ),
        ),
      )

      const conventions = state.conventions
      const recipes = state.recipes

      const conventionsPanel = h(
        'div',
        { className: 'dat-panel', style: view === 'conventions' ? undefined : { display: 'none' } },
        conventions.status === 'loading' && !conventions.doc ? h(Skeleton) : null,
        conventions.status === 'error'
          ? h(ErrorBox, { tr, message: conventions.message, onRetry: () => load('conventions') })
          : null,
        conventions.doc
          ? [
              h(StatusBar, {
                key: 'bar',
                tr,
                doc: conventions.doc,
                loading: conventions.status === 'loading',
                onReload: () => load('conventions'),
              }),
              h(
                'div',
                { key: 'mode', className: 'dat-bar' },
                h(
                  'div',
                  { className: 'dat-segmented', role: 'group', 'aria-label': tr('viewMode') },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dat-seg',
                      'aria-pressed': String(!raw),
                      onClick: () => setRaw(false),
                    },
                    tr('rendered'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dat-seg',
                      'aria-pressed': String(raw),
                      onClick: () => setRaw(true),
                    },
                    tr('source'),
                  ),
                ),
              ),
              conventions.doc.text.length === 0
                ? h('div', { key: 'empty', className: 'dat-muted' }, tr('emptyFile'))
                : raw
                  ? h(
                      'pre',
                      {
                        key: 'body',
                        className: 'dat-pre',
                        tabIndex: 0,
                        'aria-label': conventions.doc.displayPath,
                      },
                      conventions.doc.text,
                    )
                  : h(
                      'div',
                      {
                        key: 'body',
                        className: 'dat-md',
                        tabIndex: 0,
                        'aria-label': conventions.doc.displayPath,
                      },
                      renderMarkdown(conventionBlocks),
                    ),
            ]
          : null,
      )

      let recipesBody = null
      if (recipes.doc) {
        recipesBody = h(
          'div',
          { className: 'dat-panel' },
          h(StatusBar, {
            tr,
            doc: recipes.doc,
            loading: recipes.status === 'loading',
            onReload: () => load('recipes'),
          }),
          h('input', {
            className: 'dat-input',
            type: 'search',
            value: query,
            placeholder: tr('filterPlaceholder'),
            'aria-label': tr('filterPlaceholder'),
            onChange: (event) => setQuery(event.target.value),
          }),
          tables.length === 0
            ? h('div', { className: 'dat-muted' }, tr('noTables'))
            : filtered.length === 0
              ? h('div', { className: 'dat-muted' }, tr('noMatch'))
              : filtered.map((table, tableIndex) =>
                  h(
                    'div',
                    { className: 'dat-table-wrap', key: `t${tableIndex}` },
                    h(
                      'table',
                      { className: 'dat-table' },
                      h(
                        'thead',
                        null,
                        h(
                          'tr',
                          null,
                          table.header.map((cell, cellIndex) =>
                            h('th', { key: cellIndex }, cell || tr('colActions')),
                          ),
                        ),
                      ),
                      h(
                        'tbody',
                        null,
                        table.rows.map((row, rowIndex) =>
                          h(
                            'tr',
                            { key: rowIndex },
                            row.map((cell, cellIndex) => {
                              const isCommand = cellIndex === 1
                              return h(
                                'td',
                                { key: cellIndex, className: isCommand ? 'dat-code' : undefined },
                                highlight(cell, needle),
                              )
                            }),
                            h(
                              'td',
                              { className: 'dat-clip' },
                              h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'dat-btn',
                                  disabled: !row[1],
                                  onClick: () => onCopy(`${tableIndex}:${rowIndex}`, row[1]),
                                },
                                copiedRow === `${tableIndex}:${rowIndex}` ? tr('copied') : tr('copy'),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
          copyFailed ? h('div', { className: 'dat-muted' }, tr('copyFailed')) : null,
        )
      }

      const recipesPanel = h(
        'div',
        { className: 'dat-panel', style: view === 'recipes' ? undefined : { display: 'none' } },
        recipes.status === 'loading' && !recipes.doc ? h(Skeleton) : null,
        recipes.status === 'error'
          ? h(ErrorBox, { tr, message: recipes.message, onRetry: () => load('recipes') })
          : null,
        recipesBody,
      )

      return h(
        'div',
        { 'data-dsh-agents-tab': '' },
        segmented,
        conventionsPanel,
        recipesPanel,
      )
    }

    /** Browser plugin body: dictionaries, stylesheet, Remote mount, tab registration. */
    async function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-agents-tab: dictionaries')
      ctx.effect(() => installStyles(), 'dsh-agents-tab: stylesheet')
      await ctx.remote.$mount(AGENTS_TAB_REMOTE)
      ctx.inject(['remote.agentsTab'], (scope) => {
        const slots = scope.get('slots')
        const t = scope.locale.bind(NS)
        const readDoc = async (kind) => {
          const result = await scope.remote.agentsTab.readDoc(kind)
          if (!result || result.ok !== true) {
            const error = result && result.error
            throw new Error(error ? `${error.code}: ${error.message}` : 'agentsTab.readDoc failed')
          }
          return result.value
        }
        slots.inject('plugins.tab', () =>
          slots.register(
            {
              name: 'plugins.tab',
              id: 'agents',
              order: 40,
              label: () => t('tab'),
              locale: NS,
              inject: () => ({ readDoc }),
            },
            AgentsTab,
          ),
        )
      })
    }

    return { name, inject, apply, AgentsTab }
  },
})
