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

// The title set by useHead(), as Solid writes it in the head it hands over
const HOOK_TITLE = /<title data-dh="title">[\s\S]*?<\/title>/g

// The stream a reader was taken from, starting again from a chunk already read
function resumeStream<T>(first: ReadableStreamReadResult<T>, reader: ReadableStreamDefaultReader<T>) {
  return new ReadableStream<T>({
    start(controller) {
      if (first.done) controller.close()
      else controller.enqueue(first.value)
    },
    async pull(controller) {
      const { done, value } = await reader.read()
      if (done) controller.close()
      else controller.enqueue(value)
    },
    cancel: reason => reader.cancel(reason)
  })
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
  settled,
  hydration,
  streaming
}: SolidRenderContext) {
  // What useHead() registers. Solid splices it into the <head> of a document it renders itself:
  // this one is vike-lite's, so Solid hands it over instead, and without `onHead` drops it
  let hookHead = ''
  const onHead = (head: string) => { hookHead += head }

  // Static markup, never hydrated: without `noScripts` async data in <Head> emits a script lacking the nonce, which reads `_$HY` before it exists
  const headHtml = Head ? renderToString(() => (
    <NoHydration>
      <PageContextProvider pageContext={pageContext} setPageContext={() => { }}>
        <Head />
      </PageContextProvider>
    </NoHydration>
  ), { noScripts: true, onHead }) : ''

  // Read once Solid has handed over its head, i.e. after the render it belongs to
  const getShellParams = () => {
    const hookTitles = hookHead.match(HOOK_TITLE)
    return {
      // A single <title>: the one of useHead() over the one of `+title`, and the app's over the one registered in `+Head`
      pageTitleTag: hookTitles ? hookTitles.at(-1)! : pageTitleTag,
      cssLinks,
      jsPreloads,
      headHtml: headHtml + hookHead.replaceAll(HOOK_TITLE, ''),
      serializedContext,
      entryClient,
      nonce
    }
  }

  // Without the nonce a CSP blocks this script: `_$HY` is then missing and the client renders from scratch instead of hydrating
  const hydrationScript = hydration ? generateHydrationScript({ nonce }) : ''

  if (!hydration)
    // Client Takeover: no server-side rendering of the app, only the shell
    return renderHtmlShell({ ...getShellParams(), appHtml: '' })

  const renderApp = () => (
    <RouterApp
      routes={[]}
      errorRoute={null}
      initialUrl={pageContext.urlOriginal}
      initialContext={pageContext}
      initialView={{ Page, Layout: Layout ?? null, Head: null }}
    />
  )

  // Streamed markup starts with the <Loading> fallbacks, which inline scripts replace as the content
  // arrives: a `settled` reader doesn't run them, so it gets the buffered render
  if (streaming && !settled) {
    // @solidjs/web's renderToStream() writes markup chunks as they resolve (e.g. past
    // <Loading> boundaries). Its `readable` is a standard WHATWG `ReadableStream`
    // that reads identically on Node.js, Deno, Bun and Edge runtimes.
    // `signal` covers the hosts that don't cancel the response body when the client leaves.
    const reader = renderToStream(renderApp, { nonce, signal, onHead }).readable.getReader()
    // Solid hands over its head right before its first chunk: the document's <head> has to wait for it.
    // What useHead() registers later, inside a <Loading>, comes with the stream and is applied in the browser.
    const first = await reader.read()
    return renderHtmlShellStream({
      ...getShellParams(), appStream: resumeStream(first, reader),
      extraHeadHtml: hydrationScript
    })
  }

  // renderToStream() is thenable: awaiting it resolves the fully-buffered markup.
  // It rejects with `signal.reason` when the client leaves, which renderPage() answers with a 499.
  const appHtml = await renderToStream(renderApp, { nonce, signal, onHead })

  return renderHtmlShell({
    ...getShellParams(), appHtml,
    extraHeadHtml: hydrationScript
  })
}
