import { describe, it, expect } from 'vitest'
import { render } from '@solidjs/testing-library'
import { untrack } from 'solid-js'
import { useHydrated } from '../src/hooks/useHydrated'

function TestComponent() {
  const isHydrated = useHydrated()
  return <div data-testid="status">{isHydrated() ? 'hydrated' : 'pending'}</div>
}

describe('useHydrated', () => {
  it('is hydrated from the start when rendering without server markup to hydrate', () => {
    let hydratedAtCall: boolean | undefined
    render(() => {
      hydratedAtCall = untrack(useHydrated())
      return null
    })
    expect(hydratedAtCall).toBe(true)
  })

  it('becomes hydrated after mount', async () => {
    const { findByTestId } = render(() => <TestComponent />)
    const el = await findByTestId('status')
    expect(el.textContent).toBe('hydrated')
  })
})
