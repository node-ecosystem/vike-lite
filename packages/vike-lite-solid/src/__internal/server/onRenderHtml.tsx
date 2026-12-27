import { NoHydration, generateHydrationScript, renderToStream, renderToString } from '@solidjs/web'
import type { Component, ParentComponent } from 'solid-js'
import { renderHtmlShell, renderHtmlShellStream } from 'vike-lite/__internal/server'
import type { RenderContext } from 'vike-lite/__internal/shared'

import { PageContextProvider } from '../shared/PageContextProvider'
import { RouterApp } from '../shared/RouterApp'

interface SolidRenderContext extends RenderContext {
  Page: Component
  Head?: Component
  Layout?: ParentComponent
  hydration: boolean
  /**
   * Stream the app markup via the Web Streams API (`ReadableStream`) instead of
   * buffering it into a single string before sending it. Ignored in Client
   * Takeover mode (`hydration: false`), since there's no server-rendered app
   * markup to stream in the first place.
   * @default true
   */
  streaming?: boolean
}

export async function onRenderHtml({
  pageContext,
  Page,
  Head,
  Layout,
  pageTitleTag,
  serializedContext,
  assets: { cssLinks, jsPreloads, entryClient },
  nonce,
  signal,
  hydration,
  streaming
}: SolidRenderContext) {
  // Static markup, never hydrated: without `noScripts` async data in <Head> emits a script lacking the nonce, which reads `_$HY` before it exists
  const headHtml = Head ? renderToString(() => (
    <NoHydration>
      <PageContextProvider pageContext={pageContext} setPageContext={() => { }}>
        <Head />
      </PageContextProvider>
    </NoHydration>
  ), { noScripts: true }) : ''

  // Without the nonce a CSP blocks this script: `_$HY` is then missing and the client renders from scratch instead of hydrating
  const hydrationScript = hydration ? generateHydrationScript({ nonce }) : ''

  if (!hydration)
    // Client Takeover: no server-side rendering of the app, only the shell
    return renderHtmlShell({ pageTitleTag, cssLinks, jsPreloads, headHtml, appHtml: '', serializedContext, entryClient, nonce })

  const renderApp = () => (
    <RouterApp
      routes={[]}
      errorRoute={null}
      initialUrl={pageContext.urlOriginal}
      initialContext={pageContext}
      initialView={{ Page, Layout: Layout ?? null, Head: null }}
    />
  )

  if (streaming) {
    // @solidjs/web's renderToStream() writes markup chunks as they resolve (e.g. past
    // <Loading> boundaries). Its `readable` is a standard WHATWG `ReadableStream`
    // that reads identically on Node.js, Deno, Bun and Edge runtimes.
    // `signal` covers the hosts that don't cancel the response body when the client leaves.
    const appStream = renderToStream(renderApp, { nonce, signal }).readable
    return renderHtmlShellStream({
      pageTitleTag, cssLinks, jsPreloads, headHtml, appStream, serializedContext, entryClient, nonce,
      extraHeadHtml: hydrationScript
    })
  }

  // renderToStream() is thenable: awaiting it resolves the fully-buffered markup.
  // It rejects with `signal.reason` when the client leaves, which renderPage() answers with a 499.
  const appHtml = await renderToStream(renderApp, { nonce, signal })

  return renderHtmlShell({
    pageTitleTag, cssLinks, jsPreloads, headHtml, appHtml, serializedContext, entryClient, nonce,
    extraHeadHtml: hydrationScript
  })
}
