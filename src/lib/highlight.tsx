import { memo } from 'react'

// Groups: 1 string, 2 colon after a JSON key, 3 keyword, 4 number.
const TOKEN =
  /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')(\s*:)?|\b(true|false|null|None|True|False|const|await|import|curl)\b|(?<![\w-])(-?\d+(?:\.\d+)?)\b/g

export const Highlight = memo(function Highlight({ code }: { code: string }) {
  const parts: React.ReactNode[] = []
  let last = 0
  for (const match of code.matchAll(TOKEN)) {
    const [text, string, colon, keyword] = match
    if (match.index > last) parts.push(code.slice(last, match.index))
    const kind = string ? (colon ? 'key' : 'string') : keyword ? 'keyword' : 'number'
    parts.push(<span key={match.index} className={`tok-${kind}`}>{string ?? text}</span>)
    if (colon) parts.push(colon)
    last = match.index + text.length
  }
  parts.push(code.slice(last))
  return <>{parts}</>
})
