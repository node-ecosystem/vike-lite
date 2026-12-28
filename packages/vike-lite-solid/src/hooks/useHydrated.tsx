import { isServer } from '@solidjs/web'
import { createSignal, isHydrating, onSettled, type Accessor } from 'solid-js'

/**
Hook to safely render client-only components without triggering Hydration Mismatch.

Returns `false` during Server-Side Rendering and while the component is hydrating.
Returns `true` once it has hydrated, and from the start when there is nothing to hydrate:
a component created after hydration, or rendered from scratch (Client Takeover).
@link https://github.com/vikejs/vike-solid/blob/main/packages/vike-solid/hooks/useHydrated.tsx
@example
```tsx
const isHydrated = useHydrated()

return (
  <Show fallback={<p>Loading player...</p>} when={isHydrated()}>
    <VideoPlayer />
  </Show>
)
```
*/
export function useHydrated(): Accessor<boolean> {
  // Per component rather than shared, so that one hydrating later than the others still starts from `false`.
  // `isHydrating()` is `false` on the server too, hence `isServer`.
  const [isHydrated, setHydrated] = createSignal(!isServer && !isHydrating())

  // Never runs on the server
  onSettled(() => {
    setHydrated(true)
  })

  return isHydrated
}
