import { describe, it, beforeEach, afterEach, vi } from 'vitest'
import { strictEqual, deepStrictEqual, ok } from 'node:assert/strict'

import { renderPage } from '../src/server/renderPage'
import { setVikeState } from '../src/shared/store'
import type { RenderContext } from '../src/__internal/shared'

function makeRoute(overrides: Record<string, unknown> = {}) {
  return {
    path: '/',
    page: 'index',
    Page: async () => ({ default: () => null }),
    ...overrides
  }
}

describe('renderPage — server-side pageContext', () => {
  let capturedContexts: RenderContext['pageContext'][]

  beforeEach(() => {
    capturedContexts = []
    setVikeState({
      routes: [makeRoute()] as any,
      errorRoute: makeRoute({ path: undefined, page: 'error' }) as any,
      config: {
        onRenderClient: async () => ({ default: () => { } }),
        async onRenderHtml(ctx: RenderContext) {
          capturedContexts.push(ctx.pageContext)
          return '<html></html>'
        }
      } as any,
      manifest: null
    })
  })

  it('renders a matched page with isClientSide:false in the pageContext passed to onRenderHtml', async () => {
    const res = await renderPage(new Request('http://localhost/'))
    strictEqual(res.status, 200)
    strictEqual(capturedContexts.length, 1)
    strictEqual(capturedContexts[0].isClientSide, false)
  })

  it('renders the 404 error page with isClientSide:false in the pageContext passed to onRenderHtml', async () => {
    const res = await renderPage(new Request('http://localhost/does-not-exist'))
    strictEqual(res.status, 404)
    strictEqual(capturedContexts.length, 1)
    strictEqual(capturedContexts[0].isClientSide, false)
    strictEqual(capturedContexts[0].is404, true)
  })

  it('the .pageContext.json endpoint reports isClientSide:false for a matched page', async () => {
    const res = await renderPage(new Request('http://localhost/index.pageContext.json'))
    strictEqual(res.status, 200)
    const json = await res.json()
    strictEqual(json.isClientSide, false)
  })

  it('accepts and ignores extra platform-injected keys (e.g. Vercel-style { params })', async () => {
    // Regression: renderPage's options param was typed `{ [key: string]: any }`,
    // now `{ [key: string]: unknown }` — make sure passing extra keys still works at runtime.
    const res = await renderPage(new Request('http://localhost/'), { nonce: 'abc', params: { id: '1' } })
    strictEqual(res.status, 200)
    ok(res)
  })
})

function useRenderer(onRenderHtml: (ctx: RenderContext) => Promise<string>) {
  setVikeState({
    routes: [makeRoute()] as any,
    errorRoute: makeRoute({ path: undefined, page: 'error' }) as any,
    config: { onRenderClient: async () => ({ default: () => { } }), onRenderHtml } as any,
    manifest: null
  })
}

describe('renderPage — client leaving during the render', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('answers 499 without rendering the error page when the renderer rejects with the reason of the request signal', async () => {
    const client = new AbortController()
    const logged = vi.spyOn(console, 'error').mockImplementation(() => { })
    let renders = 0
    useRenderer(async ({ signal }) => {
      renders++
      client.abort()
      throw signal!.reason
    })

    const res = await renderPage(new Request('http://localhost/', { signal: client.signal }))

    strictEqual(res.status, 499)
    strictEqual(renders, 1)
    strictEqual(logged.mock.calls.length, 0)
  })

  it('still renders the error page for a render error that is not the abort itself', async () => {
    const client = new AbortController()
    vi.spyOn(console, 'error').mockImplementation(() => { })
    const renderedAsError: boolean[] = []
    useRenderer(async ({ pageContext }) => {
      renderedAsError.push(!!pageContext.is500)
      if (pageContext.is500) return '<html></html>'
      client.abort()
      throw new Error('render bug')
    })

    const res = await renderPage(new Request('http://localhost/', { signal: client.signal }))

    strictEqual(res.status, 500)
    deepStrictEqual(renderedAsError, [false, true])
  })
})

describe('renderPage — reader that does not run scripts', () => {
  it('hands `settled` to the renderer, for a page and for the error page', async () => {
    const settled: unknown[] = []
    useRenderer(async (ctx) => {
      settled.push(ctx.settled)
      return '<html></html>'
    })

    await renderPage(new Request('http://localhost/'), { settled: true })
    await renderPage(new Request('http://localhost/does-not-exist'), { settled: true })
    await renderPage(new Request('http://localhost/'))

    deepStrictEqual(settled, [true, true, undefined])
  })
})
