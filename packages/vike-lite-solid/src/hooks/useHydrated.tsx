import { createSignal, onSettled } from 'solid-js'

// On the server this signal is never written, so it always reads `false`
const [isHydrated, setHydrated] = createSignal(false)

/**
 * Hook to safely render client-only components without triggering Hydration Mismatch.
 * 
 * Returns `false` during Server-Side Rendering and the initial Hydration phase.
 * Returns `true` immediately after the component is mounted on the client.
 * @link https://github.com/vikejs/vike-solid/blob/main/packages/vike-solid/hooks/useHydrated.tsx
 * @example
 * ```tsx
 * const isHydrated = useHydrated()
 * 
 * return (
 *   <Show fallback={<p>Loading player...</p>} when={isHydrated()}>
 *     <VideoPlayer />
 *   </Show>
 * )
 * ```
 */
export function useHydrated() {
  onSettled(() => {
    // ONLY on Client AFTER hydration
    // Update the global signal, so all listening components re-render
    setHydrated(true)
  })

  return isHydrated
}
