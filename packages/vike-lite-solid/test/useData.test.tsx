import { describe, it, expect } from 'vitest'
import { render } from '@solidjs/testing-library'
import { createStore, flush, reconcile, type StoreSetter } from 'solid-js'
import type { PageContext } from 'vike-lite'

import { PageContextProvider } from '../src/__internal/shared/PageContextProvider'
import { useData } from '../src/hooks/useData'

// A component that outlives the navigation, as a +Layout or a +Page shared by two URLs does
function setup(initialData?: unknown) {
  type Data = { id?: number; title?: string }

  let setPageContext!: StoreSetter<PageContext>
  let setData!: StoreSetter<Data>

  const { getByTestId } = render(() => {
    const [pageContext, set] = createStore<PageContext>(toPageContext('/a', initialData))
    setPageContext = set
    return (
      <PageContextProvider pageContext={pageContext} setPageContext={set}>
        {(() => {
          const [data, setter] = useData<Data>()
          setData = setter
          return <p data-testid="title">{data.title ?? 'none'}</p>
        })()}
      </PageContextProvider>
    )
  })

  return {
    title: () => getByTestId('title').textContent,
    setData,
    navigate(pathname: string, data?: unknown) {
      setPageContext(reconcile(toPageContext(pathname, data)))
      flush()
    }
  }
}

function toPageContext(urlPathname: string, data?: unknown) {
  return {
    urlOriginal: `http://localhost${urlPathname}`, urlPathname, routeParams: {}, search: '', isClientSide: true,
    ...(data !== undefined && { data })
  } as PageContext
}

describe('useData', () => {
  it('follows data replaced upon navigation, and its setter writes to the new data', () => {
    const { title, navigate, setData } = setup({ id: 1, title: 'A' })
    expect(title()).toBe('A')

    // A different `id` makes reconcile() replace `pageContext.data` instead of merging into it
    navigate('/b', { id: 2, title: 'B' })
    expect(title()).toBe('B')

    setData((draft) => { draft.title = 'B, renamed' })
    flush()
    expect(title()).toBe('B, renamed')
  })

  it('follows data that appears and disappears', () => {
    const { title, navigate } = setup()
    expect(title()).toBe('none')

    navigate('/b', { title: 'B' })
    expect(title()).toBe('B')

    navigate('/c')
    expect(title()).toBe('none')
  })

  it('keeps working when a page answers with a list instead of a record', () => {
    const { title, navigate } = setup({ title: 'A' })

    navigate('/b', [{ title: 'ignored' }])
    expect(title()).toBe('none')

    navigate('/c', { title: 'C' })
    expect(title()).toBe('C')
  })
})
