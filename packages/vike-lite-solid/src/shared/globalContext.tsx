import { createContext, type Context, type Store, type StoreSetter } from 'solid-js'
import type { PageContext } from 'vike-lite'

export interface InternalContextValue<Data = unknown> {
  state: Store<PageContext<Data>>
  setState: StoreSetter<PageContext<Data>>
}

const KEY = Symbol.for('vike-lite-solid:context')

type GlobalContext = { solidContext: Context<InternalContextValue<unknown>> }

export const globalContext: GlobalContext =
  (globalThis as { [KEY]?: GlobalContext | undefined })[KEY] ??= { solidContext: createContext<InternalContextValue<unknown>>() }
