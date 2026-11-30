// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { renderCodyMarkdown, stabilizeStreamingMarkdown } from './markdown.js'

describe('renderCodyMarkdown', () => {
  it('renders rich Markdown and keeps generated controls', () => {
    const html = renderCodyMarkdown(['## 状态', '', '| 项目 | 状态 |', '| --- | --- |', '| `src/app.ts:42` | ready |', '', '- [x] done', '', '```ts', 'const ready = true', '```'].join('\n'))
    expect(html).toContain('状态')
    expect(html).toContain('<table>')
    expect(html).toContain('data-markdown-action="open-file"')
    expect(html).toContain('data-markdown-action="copy-table"')
    expect(html).toContain('data-markdown-action="copy-code"')
  })

  it('does not execute raw HTML or javascript URLs', () => {
    const html = renderCodyMarkdown('<script>alert(1)</script>\n[bad](javascript:alert(1))')
    expect(html).not.toContain('<script')
    expect(html).not.toContain('href="javascript:')
  })

  it('turns local Markdown file links into file-preview actions and keeps web links as anchors', () => {
    const html = renderCodyMarkdown([
      '[自测报告](/workspace/specs/test/report.md#L42)',
      '[走查](../specs/code-review.md)',
      '[官网](https://example.com/docs/report.md)',
      '[章节](/workspace/specs/test/report.md#overview)',
    ].join('\n\n'))
    expect(html).toContain('data-markdown-action="open-file"')
    expect(html).toContain('data-file-path="/workspace/specs/test/report.md"')
    expect(html).toContain('data-file-line="42"')
    expect(html).toContain('data-file-path="../specs/code-review.md"')
    expect(html).toContain('href="https://example.com/docs/report.md"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('href="/workspace/specs/test/report.md#overview"')
  })

  it('renders Gemini file URLs as labelled workspace preview buttons', () => {
    const container = document.createElement('div')
    container.innerHTML = renderCodyMarkdown([
      '已读取 [context.md](file:///workspace/docs/context.md)。',
      '> 查看 [`发布计划.md`](file://localhost/workspace/docs/%E5%8F%91%E5%B8%83%20%E8%AE%A1%E5%88%92.md#L12)',
    ].join('\n\n'))
    const buttons = [...container.querySelectorAll<HTMLButtonElement>('button[data-markdown-action="open-file"]')]
    expect(buttons.map(button => [button.textContent, button.dataset.filePath, button.dataset.fileLine])).toEqual([
      ['context.md', '/workspace/docs/context.md', ''],
      ['发布计划.md', '/workspace/docs/发布 计划.md', '12'],
    ])
    expect(buttons[1]?.querySelector('code')?.textContent).toBe('发布计划.md')
    expect(container.textContent).not.toContain('file://')
  })

  it('keeps unsafe file URLs out of preview actions and browser file requests', () => {
    const container = document.createElement('div')
    container.innerHTML = renderCodyMarkdown([
      '[远程文件](file://example.com/share/readme.md)',
      '[异常路径](file:///%2Fworkspace/docs/context.md)',
      '[无效路径](file:///workspace/%00context.md)',
      '![本地图片](file:///workspace/docs/screenshot.png)',
    ].join('\n\n'))
    expect(container.querySelector('a[href^="file:"], button, img')).toBeNull()
    expect(container.textContent).toContain('本地图片')
  })

  it('makes a partial streaming code fence renderable', () => {
    expect(stabilizeStreamingMarkdown('```ts\nconst answer = 42')).toMatch(/```$/u)
  })

  it('renders Mermaid on a white canvas', () => {
    const html = renderCodyMarkdown('```mermaid\ngraph TD\nA --> B\n```')
    expect(html).toContain('markdown-diagram-stage')
    expect(html).toContain('background:#fff')
  })
})
