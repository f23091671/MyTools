/**
 * Host half of the Conventions tab: serves the two whitelisted user documents
 * over the `agentsTab` Remote namespace.
 *
 * Paths are never accepted from the client: `readDoc` takes one enum key.
 *
 * This package lives outside the profile, so a bare `@deepseek-ai/*` import
 * cannot be resolved from its real path; the shipped module is loaded from the
 * running installation instead. The resolved path is the same physical file the
 * Host already loaded, so no second copy of cordis is created.
 *
 * @module @local/dsh-agents-tab
 */
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readDocument, resolveHome } from './doc-reader.js'

/** Cordis plugin name. */
export const name = 'agents-tab'

/** Candidate paths of one shipped module inside a running installation. */
function shippedModuleCandidates(packageName, entry) {
  const candidates = []
  const install = process.env.DSH_INSTALL_DIR
  if (typeof install === 'string' && install.length > 0) {
    candidates.push(join(dirname(install), packageName, entry))
  }
  const resources = process.resourcesPath
  if (typeof resources === 'string' && resources.length > 0) {
    candidates.push(join(resources, 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', packageName, entry))
  }
  return candidates
}

/** Import one module shipped with the running installation. */
async function importShipped(packageName, entry) {
  let firstError
  try {
    return await import(`@deepseek-ai/${packageName}`)
  } catch (error) {
    firstError = error
  }
  for (const candidate of shippedModuleCandidates(packageName, entry)) {
    try {
      return await import(pathToFileURL(candidate).href)
    } catch (error) {
      firstError ??= error
    }
  }
  throw firstError
}

const { TypertRemoteService } = await importShipped('dsh-typert-protocol', 'lib/index.js')

/** Host service exported over the `agentsTab` Remote namespace. */
class AgentsTabService extends TypertRemoteService {
  /** @param ctx - owning context. */
  constructor(ctx) {
    super(ctx, 'agentsTab')
  }

  /**
   * Read one whitelisted document.
   *
   * @param kind - `"agents"` or `"recipes"`; any other value is rejected.
   * @returns the document plus its absolute and symbolic path, size, mtime and line ending.
   */
  readDoc(kind) {
    return readDocument(kind, resolveHome())
  }
}

/**
 * Mount the document service.
 *
 * @param ctx - plugin context.
 */
export function apply(ctx) {
  return ctx.plugin(AgentsTabService)
}
