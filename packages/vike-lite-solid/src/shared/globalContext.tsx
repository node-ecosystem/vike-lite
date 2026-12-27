import { createContext, type Context, type Store, type StoreSetter } from 'solid-js'
import type { PageContext } from 'vike-lite'

export interface InternalContextValue<Data = unknown> {
  state: Store<PageContext<Data>>
  setState: StoreSetter<PageContext<Data>>
}

const KEY = Symbol.for('vike-lite-solid:context')

type GlobalContext = { solidContext: Context<InternalContextValue<unknown>> }

// Keyed by the solid-js instance: when Vite's SSR runner re-evaluates solid-js (full reload after a file save),
// a context created by the previous instance would set its value on that instance's owner tree, not the new one
const contexts: WeakMap<typeof createContext, GlobalContext> =
  (globalThis as { [KEY]?: WeakMap<typeof createContext, GlobalContext> })[KEY] ??= new WeakMap()

let ctx = contexts.get(createContext)
if (!ctx) contexts.set(createContext, ctx = { solidContext: createContext<InternalContextValue<unknown>>() })

export const globalContext: GlobalContext = ctx
