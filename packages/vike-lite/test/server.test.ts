import { describe, it } from 'vitest'
import { strictEqual, deepStrictEqual } from 'node:assert/strict'

import { renderHtmlShellStream } from '../src/__internal/server'

const shellParams = {
  pageTitleTag: '',
  cssLinks: '',
  jsPreloads: '',
  headHtml: '',
  serializedContext: '{}',
  entryClient: '/entry.js'
}

describe('renderHtmlShellStream — cancellation', () => {
  it('cancels the app stream when the response is cancelled, so the framework stops rendering', async () => {
    const cancelReasons: unknown[] = []
    // Never produces a chunk, like a render waiting on async data
    const appStream = new ReadableStream<string>({
      cancel(reason) { cancelReasons.push(reason) }
    })

    const reader = renderHtmlShellStream({ ...shellParams, appStream }).getReader()
    await reader.read()
    await reader.cancel('client left')

    deepStrictEqual(cancelReasons, ['client left'])
    const { done } = await reader.read()
    strictEqual(done, true)
  })

  it('still ends the document with the closing tags when the app stream completes', async () => {
    const appStream = new ReadableStream<string>({
      start(controller) {
        controller.enqueue('<p>app</p>')
        controller.close()
      }
    })

    const html = await new Response(renderHtmlShellStream({ ...shellParams, appStream })).text()

    strictEqual(html.includes('<div id="root" tabindex="-1"><p>app</p></div>'), true)
    strictEqual(html.endsWith('</body>\n</html>'), true)
  })
})
