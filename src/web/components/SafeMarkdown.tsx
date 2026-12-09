import type { ReactNode } from 'react'

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = []
  const regex = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} className="font-bold">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/)
      if (linkMatch) {
        parts.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-text font-semibold underline underline-offset-2"
          >
            {linkMatch[1]}
          </a>,
        )
      } else {
        parts.push(token)
      }
    }
    lastIndex = match.index + token.length
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }
  return parts
}

/** Renderer Markdown ringan dan aman (tanpa raw HTML / XSS). */
export default function SafeMarkdown({ content }: { content: string }) {
  if (!content.trim()) return null
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let listItems: string[] = []
  let key = 0

  function flushList() {
    if (listItems.length === 0) return
    blocks.push(
      <ul key={key++} className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
        {listItems.map((item, i) => (
          <li key={i}>{renderInline(item)}</li>
        ))}
      </ul>,
    )
    listItems = []
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      flushList()
      continue
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2).trim())
      continue
    }
    flushList()
    if (line.startsWith('### ')) {
      blocks.push(
        <h3 key={key++} className="pt-2 text-base font-bold">
          {renderInline(line.slice(4))}
        </h3>,
      )
    } else if (line.startsWith('## ')) {
      blocks.push(
        <h2 key={key++} className="pt-2 text-lg font-bold">
          {renderInline(line.slice(3))}
        </h2>,
      )
    } else {
      blocks.push(
        <p key={key++} className="text-sm leading-relaxed">
          {renderInline(line)}
        </p>,
      )
    }
  }
  flushList()

  return <div className="space-y-3">{blocks}</div>
}
