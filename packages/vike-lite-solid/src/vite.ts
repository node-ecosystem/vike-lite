import solidPlugin, { type Options as SolidOptions } from '@solidjs/vite-plugin'
import { createDepsConfigPlugin, createFrameworkAdapterPlugin } from 'vike-lite/__internal/vite'
import { mergeConfig, type PluginOption } from 'vite'

export default function vikeLiteSolid({
  hydration = true,
  streaming = true,
  solid: solidUserOptions = {}
}: {
  /** 
   * true: use hydration of SolidJS (better UX)
   * false: destroys the SSR DOM and recreates the app (Client Takeover, no hydration mismatch)
   * @default true
   */
  hydration?: boolean
  /**
   * Stream the server-rendered app markup via the Web Streams API (`ReadableStream`)
   * instead of buffering it into a single string before sending the response.
   * Uses `@solidjs/web`'s `renderToStream`, so it works the same way on Node.js,
   * Deno, Bun and Edge runtimes. Ignored when `hydration: false` (Client Takeover
   * has no server-rendered app markup to stream).
   * @default true
   */
  streaming?: boolean
  /** 
   * Advanced options passed directly to @solidjs/vite-plugin
   */
  solid?: Partial<SolidOptions>
} = {}): PluginOption[] {
  // Ensures Vite pre-bundles solid-js in dev and processes our raw .tsx source
  // through @solidjs/vite-plugin instead of externalizing it during the SSR build
  const depsConfig = createDepsConfigPlugin({ packageName: 'vike-lite-solid', optimizeDepsInclude: ['solid-js'] })

  // Provide a virtual module that vike-lite will read to discover the renderers
  const adapter = createFrameworkAdapterPlugin({ packageName: 'vike-lite-solid', hydration, streaming })

  return [
    solidPlugin(mergeConfig(
      {
        ssr: true,
        solid: { hydratable: true }
      },
      solidUserOptions
    )),
    depsConfig,
    adapter
  ]
}
