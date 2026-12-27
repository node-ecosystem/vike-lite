import { createStore, isWrappable, untrack, useContext, type StoreSetter } from 'solid-js'
import type { PageContext } from 'vike-lite'

import { globalContext } from '../shared/globalContext'

/**
Hook dedicated to `data` for convenience (returns getter and setter as an array).
`data` follows the current page across client-side navigations, also in components that outlive
the page (e.g. a `+Layout`). It's an empty object while the page has no `data`.
The setter receives a mutable draft of `data`: mutate it, or return a new value to replace it.
@link https://github.com/vikejs/vike-solid/blob/main/packages/vike-solid/hooks/useData.tsx
*/
export function useData<Data extends PageContext['data']>(): [Data, StoreSetter<Data>] {
  const context = useContext(globalContext.solidContext)

  const setData: StoreSetter<Data> = (fn) => {
    context.setState((state) => {
      const result = fn(state.data as Data)
      if (result !== undefined) state.data = result
    })
  }

  const initial = untrack(() => context.state.data)
  // Not something a store can hold (e.g. a string): returned as is
  if (initial != null && !isWrappable(initial)) return [initial as Data, setData]

  // A store's root stays a list or a record for its whole life: answering it with the other kind halts Solid
  const isList = Array.isArray(initial)

  // A derived store, because navigating can replace `pageContext.data` itself, which a reference read once
  // wouldn't follow https://github.com/vikejs/vike-solid/issues/114
  // Shallow: its values stay the nested stores of `pageContext`, so they aren't copied and writes land there
  const [data] = createStore<any>(() => {
    const next = context.state.data
    if (isList) return Array.isArray(next) ? [...next] : []
    return isWrappable(next) && !Array.isArray(next) ? { ...(next as object) } : {}
  }, isList ? [] : {}, { shallow: true })

  return [data as Data, setData]
}
