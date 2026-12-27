// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { Loading, createMemo } from 'solid-js'
import type { PageContextServer } from 'vike-lite'

import { onRenderHtml } from '../src/__internal/server/onRenderHtml'

const nonce = 'test-nonce'

// Async data makes Solid emit its own inline scripts, on top of the hydration bootstrap
function useAsyncText() {
  return createMemo(async () => {
    await new Promise(resolve => setTimeout(resolve, 10))
    return 'Loaded'
  })
}

function Page() {
  const title = useAsyncText()
  return (
    <Loading fallback={<p>Loading</p>}>
      <h1>{title()}</h1>
    </Loading>
  )
}

function Head() {
  const description = useAsyncText()
  return (
    <Loading fallback={<meta name="description" content="Loading" />}>
      <meta name="description" content={description()} />
    </Loading>
  )
}

async function renderPage(options: { hydration: boolean; streaming: boolean }) {
  const html = await onRenderHtml({
    pageContext: {
      urlOriginal: 'http://localhost/', urlPathname: '/', routeParams: {}, search: '', isClientSide: false
    } as unknown as PageContextServer,
    Page,
    Head,
    pageTitleTag: '<title>Test</title>',
    serializedContext: '{}',
    assets: { cssLinks: '', jsPreloads: '', entryClient: '/entry.js' },
    nonce,
    ...options
  })
  return typeof html === 'string' ? html : new Response(html).text()
}

const scriptTags = (html: string) => html.match(/<script\b[^>]*>/g) ?? []

describe('onRenderHtml', () => {
  it.each([
    { hydration: true, streaming: false },
    { hydration: true, streaming: true },
    { hydration: false, streaming: true }
  ])('sets the CSP nonce on every script (%o)', async (options) => {
    const html = await renderPage(options)
    const scripts = scriptTags(html)

    // The hydration bootstrap is the script the client checks before hydrating
    expect(html.includes('_$HY')).toBe(options.hydration)
    expect(scripts.length).toBeGreaterThan(options.hydration ? 2 : 1)
    expect(scripts.filter(tag => !tag.includes(`nonce="${nonce}"`))).toEqual([])
  })
})
