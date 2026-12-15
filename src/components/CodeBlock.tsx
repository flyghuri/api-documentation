import { useEffect, useRef, useState } from 'react'
import { Highlight } from '../lib/highlight'
import { Check, Copy } from './Icons'

interface Props {
  title: string
  tabs: { label: string; code: string }[]
}

const COLLAPSED_LINES = 32

export function CodeBlock({ title, tabs }: Props) {
  const [active, setActive] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const { code } = tabs[active]
  const lines = code.split('\n')
  const collapsible = lines.length > COLLAPSED_LINES + 8
  const visible = collapsible && !expanded ? lines.slice(0, COLLAPSED_LINES).join('\n') : code

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      return // Clipboard access is blocked: the reader can still select the text.
    }
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="code">
      <div className="code-head">
        <span className="code-title">{title}</span>
        {tabs.length > 1 && (
          <div className="code-tabs">
            {tabs.map((tab, i) => (
              <button key={tab.label} aria-pressed={i === active} onClick={() => { setActive(i); setExpanded(false) }}>
                {tab.label}
              </button>
            ))}
          </div>
        )}
        <button className="copy" onClick={copy} aria-label={copied ? 'Copied' : `Copy ${title.toLowerCase()}`}>
          {copied ? <Check /> : <Copy />}
        </button>
      </div>
      <pre tabIndex={0} className={collapsible && !expanded ? 'faded' : ''}><code><Highlight code={visible} /></code></pre>
      {collapsible && (
        <button className="code-more" onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show less' : `Show all ${lines.length} lines`}
        </button>
      )}
    </div>
  )
}

export const JsonBlock = ({ title, value }: { title: string; value: unknown }) => (
  <CodeBlock title={title} tabs={[{ label: 'JSON', code: JSON.stringify(value, null, 2) }]} />
)
