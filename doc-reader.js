/**
 * Pure document reader for the Conventions tab: no Harness imports, so the same
 * module runs inside the Host and under a plain `node` test.
 *
 * @module @local/dsh-agents-tab/doc-reader
 */
import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

/** Read ceiling: a larger file is refused, never truncated. */
export const MAX_BYTES = 512 * 1024

/** Default harness home directory name under the OS home. */
export const HOME_DIR_NAME = '.dsh'

/**
 * The only documents this plugin may touch. The client never supplies a path —
 * it supplies one of these keys.
 */
export const DOCUMENTS = Object.freeze({
  agents: Object.freeze({ file: 'AGENTS.md' }),
  recipes: Object.freeze({ file: 'command-recipes.md' }),
})

/** Build one coded failure so the panel can show a stable error code. */
export function failure(code, message, cause) {
  const error = new Error(`[${code}] ${message}`, cause === undefined ? undefined : { cause })
  error.code = code
  return error
}

/** Expand `~`, `~/` and `~\` against the OS home. */
export function expandHome(path) {
  if (path === '~') return homedir()
  if (path.startsWith('~/') || path.startsWith('~\\')) return join(homedir(), path.slice(2))
  return path
}

/**
 * Effective harness home: `$DSH_HOME` when set and non-blank, else `~/.dsh`.
 *
 * @param env - environment mapping to read; defaults to `process.env`.
 */
export function resolveHome(env = process.env) {
  const configured = env.DSH_HOME
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return resolve(expandHome(configured))
  }
  return join(homedir(), HOME_DIR_NAME)
}

/**
 * Symbolic form of the resolved home for display.
 *
 * @param home - an absolute home returned by {@link resolveHome}.
 * @returns `~/.dsh` for the default home, otherwise `$DSH_HOME`.
 */
export function displayHome(home) {
  return home === resolve(join(homedir(), HOME_DIR_NAME)) ? `~/${HOME_DIR_NAME}` : '$DSH_HOME'
}

/**
 * Absolute path of one whitelisted document.
 *
 * @param kind - `"agents"` or `"recipes"`.
 * @param home - absolute harness home.
 */
export function documentPath(kind, home) {
  const entry = DOCUMENTS[kind]
  if (entry === undefined) {
    throw failure('E_DOC_KIND', `unknown document "${String(kind)}" — expected "agents" or "recipes"`)
  }
  return { entry, path: join(home, entry.file) }
}

/**
 * Read one whitelisted document.
 *
 * @param kind - `"agents"` or `"recipes"`; any other value is rejected.
 * @param home - absolute harness home; defaults to the resolved `$DSH_HOME`.
 * @returns the document text plus its path, size, modification time and line ending.
 */
export async function readDocument(kind, home = resolveHome()) {
  const { entry, path } = documentPath(kind, home)
  const displayPath = `${displayHome(home)}/${entry.file}`

  let info
  try {
    info = await stat(path)
  } catch (cause) {
    const code =
      cause?.code === 'ENOENT' ? 'E_DOC_MISSING' : cause?.code === 'EACCES' ? 'E_DOC_DENIED' : 'E_DOC_STAT'
    throw failure(code, `cannot read ${displayPath}: ${cause?.message ?? 'stat failed'}`, cause)
  }
  if (!info.isFile()) throw failure('E_DOC_TYPE', `${displayPath} is not a regular file`)
  if (info.size > MAX_BYTES) {
    throw failure('E_DOC_TOO_LARGE', `${displayPath} is ${info.size} bytes, above the ${MAX_BYTES} byte read limit`)
  }

  let buffer
  try {
    buffer = await readFile(path)
  } catch (cause) {
    throw failure('E_DOC_READ', `reading ${displayPath} failed: ${cause?.message ?? 'read failed'}`, cause)
  }

  const text = buffer.toString('utf8')
  return {
    kind,
    path,
    displayPath,
    exists: true,
    bytes: buffer.length,
    mtimeMs: Math.round(info.mtimeMs),
    eol: text.includes('\r\n') ? 'crlf' : 'lf',
    text,
  }
}
