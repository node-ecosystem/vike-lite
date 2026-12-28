// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { useHead } from '@solidjs/web'
import { Loading, createMemo, onCleanup, type Component } from 'solid-js'
import type { PageContextServer } from 'vike-lite'

import { onRenderHtml } from '../src/__internal/server/onRenderHtml'
import { useHydrated } from '../src/hooks/useHydrated'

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

function PageWithHead() {
  useHead([
    { tag: 'title', props: { children: 'Title of the page' } },
    { tag: 'meta', props: { name: 'description', content: 'Description of the page' } }
  ])
  return <h1>Page</h1>
}

function HeadWithHead() {
  useHead({ tag: 'meta', props: { name: 'keywords', content: 'Keywords of +Head' } })
  return null
}

function PageWithClientOnly() {
  const isHydrated = useHydrated()
  return <p>{isHydrated() ? 'client only' : 'not hydrated'}</p>
}

function render(
  options: { hydration: boolean; streaming: boolean; settled?: boolean },
  view?: { Page: Component; Head?: Component }
) {
  return onRenderHtml({
    pageContext: {
      urlOriginal: 'http://localhost/', urlPathname: '/', routeParams: {}, search: '', isClientSide: false
    } as unknown as PageContextServer,
    ...(view ?? { Page, Head }),
    pageTitleTag: '<title>Test</title>',
    serializedContext: '{}',
    assets: { cssLinks: '', jsPreloads: '', entryClient: '/entry.js' },
    nonce,
    ...options
  })
}

async function renderPage(...parameters: Parameters<typeof render>) {
  const html = await render(...parameters)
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

  it('renders the final markup, without fallbacks, for a reader that does not run scripts', async () => {
    const streamed = await renderPage({ hydration: true, streaming: true })
    expect(streamed).toContain('<p>Loading</p>')

    const settled = await renderPage({ hydration: true, streaming: true, settled: true })
    expect(settled).toContain('<h1>Loaded</h1>')
    expect(settled).not.toContain('<p>Loading</p>')
    expect(settled).not.toContain('<template')
  })

  it.each([
    { streaming: true },
    { streaming: false }
  ])('renders what useHead() registers in the <head> (%o)', async ({ streaming }) => {
    const html = await renderPage({ hydration: true, streaming }, { Page: PageWithHead, Head: HeadWithHead })
    const head = html.slice(0, html.indexOf('</head>'))

    expect(head).toContain('content="Description of the page"')
    expect(head).toContain('content="Keywords of +Head"')
    // The title of useHead() replaces the one of `+title`, instead of being a second <title>
    expect(head.match(/<title\b[^>]*>[^<]*/g)).toEqual(['<title data-dh="title">Title of the page'])
  })

  it('stops rendering when the streamed response is cancelled', async () => {
    let disposed = false
    const PendingPage = () => {
      // Never resolves, like data still loading when the client leaves
      const title = createMemo(() => new Promise<string>(() => { }))
      const Title = () => {
        onCleanup(() => { disposed = true })
        return <h1>{title()}</h1>
      }
      return <Loading fallback={<p>Loading</p>}><Title /></Loading>
    }

    const reader = (await render({ hydration: true, streaming: true }, { Page: PendingPage }) as ReadableStream<Uint8Array>).getReader()
    await reader.read()
    await reader.cancel()

    await expect.poll(() => disposed).toBe(true)
  })

  it('renders a page as not hydrated yet', async () => {
    const html = await renderPage({ hydration: true, streaming: false }, { Page: PageWithClientOnly })

    expect(html).toContain('not hydrated')
    expect(html).not.toContain('client only')
  })
})
