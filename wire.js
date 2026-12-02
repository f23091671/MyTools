/**
 * Wire vocabulary for the Conventions tab, shared by both Typert faces.
 *
 * The host `./typert` manifest and the client Remote contribution carry the same
 * invocation shape so the two codecs cannot drift. Zod is optional here: the
 * Typert loader only requires a strict codec with a `create()` factory, and the
 * plugin keeps working without zod by falling back to a permissive schema.
 *
 * @module @local/dsh-agents-tab/wire
 */

/** Zod, when the Host can resolve it; `undefined` otherwise. */
const zod = await loadZod()

async function loadZod() {
  try {
    const mod = await import('zod')
    return mod.z ?? mod.default ?? undefined
  } catch {
    return undefined
  }
}

/** Permissive stand-in used when zod is unavailable; accepts any value. */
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

/**
 * Build one strict Typert codec.
 *
 * @param typeSymbol - generated type identity for diagnostics.
 * @param build - receives zod and returns the validating schema.
 * @returns a frozen codec accepted by the Typert loader on both faces.
 */
export function strictCodec(typeSymbol, build) {
  const schema = zod === undefined ? permissiveSchema() : build(zod)
  return Object.freeze({
    mode: 'strict',
    typeSymbol,
    create: () => schema,
  })
}

const IDENTITY = strictCodec('dsh-agents-tab/types#DocKind', (z) => z.string())

/** One read of a whitelisted conventions document. */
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

/** `agentsTab/readDoc`: read one whitelisted document by enum key. */
export const READ_DOC_DESCRIPTOR = Object.freeze({
  id: 'dsh-agents-tab#agentsTab/readDoc',
  service: 'agentsTab',
  namespace: 'agentsTab',
  method: 'readDoc',
  invocation: Object.freeze({ kind: 'direct' }),
  parameters: Object.freeze([
    Object.freeze({
      name: 'kind',
      wire: 'kind',
      source: 'json',
      codec: IDENTITY,
    }),
  ]),
  result: DOC_CODEC,
})

/** Every invocation this package owns, shared verbatim with the client face. */
export const INVOCATIONS = Object.freeze([READ_DOC_DESCRIPTOR])
