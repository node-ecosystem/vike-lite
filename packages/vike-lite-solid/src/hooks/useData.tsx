import { untrack, useContext, type StoreSetter } from 'solid-js'
import type { PageContext } from 'vike-lite'

import { globalContext } from '../shared/globalContext'

/**
 * Hook dedicated to `data` for convenience (returns getter and setter as an array).
 * The setter receives a mutable draft of `data`: mutate it, or return a new value to replace it.
 * @link https://github.com/vikejs/vike-solid/blob/main/packages/vike-solid/hooks/useData.tsx
 */
export function useData<Data extends PageContext['data']>(): [Data, StoreSetter<Data>] {
  const context = useContext(globalContext.solidContext)

  const setData: StoreSetter<Data> = (fn) => {
    context.setState((state) => {
      const result = fn(state.data as Data)
      if (result !== undefined) state.data = result
    })
  }
  // `data` is a nested store: its reads stay reactive, only the reference is read once
  return [untrack(() => context.state.data) as Data, setData]
}
