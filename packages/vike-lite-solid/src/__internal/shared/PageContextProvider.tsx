import type { JSX } from '@solidjs/web'
import type { Store, StoreSetter } from 'solid-js'
import type { PageContext } from 'vike-lite'

import { globalContext } from '../../shared/globalContext'

export function PageContextProvider(props: {
  children: JSX.Element
  pageContext: Store<PageContext>
  setPageContext: StoreSetter<PageContext>
}) {
  const Provider = globalContext.solidContext

  return (
    <Provider value={{
      get state() { return props.pageContext },
      get setState() { return props.setPageContext }
    }}>
      {props.children}
    </Provider>
  )
}
