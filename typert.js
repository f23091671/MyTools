/**
 * Hand-written Typert HOST manifest (same shape a generator emits), exported as
 * `./typert` so the Typert loader registers `agentsTab/readDoc` when this
 * plugin mounts.
 *
 * @module @local/dsh-agents-tab/typert
 */
import { INVOCATIONS } from './wire.js'

/** Host Typert manifest (validated by `@deepseek-ai/dsh-typert-loader`). */
export const TYPERT = Object.freeze({
  package: '@local/dsh-agents-tab',
  face: 'host',
  schemas: Object.freeze([]),
  invocations: INVOCATIONS,
  model: Object.freeze({
    services: Object.freeze([]),
    events: Object.freeze([]),
    objects: Object.freeze([]),
  }),
})
