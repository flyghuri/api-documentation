import { Link } from 'react-router-dom'
import { slugify } from '../lib/search'
import { Info, Warning } from './Icons'

/** Renders `code`, **bold** and [internal links](/path) in content strings. */
export function Text({ children }: { children: string }) {
  return (
    <>
      {children.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((part, i) => {
        if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
        if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
        const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
        return link ? <Link key={i} to={link[2]}>{link[1]}</Link> : part
      })}
    </>
  )
}

export function Heading({ level = 2, children }: { level?: 2 | 3; children: string }) {
  const Tag = `h${level}` as 'h2' | 'h3'
  const id = slugify(children)
  return (
    <Tag id={id}>
      {children}
      <a className="anchor" href={`#${id}`} aria-label={`Link to ${children}`}>#</a>
    </Tag>
  )
}

export function Callout({ kind, title, children }: { kind: 'info' | 'warning'; title: string; children: string }) {
  return (
    <div className={`callout callout-${kind}`}>
      {kind === 'info' ? <Info /> : <Warning />}
      <div>
        <strong><Text>{title}</Text></strong>
        <p><Text>{children}</Text></p>
      </div>
    </div>
  )
}

export function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={`${head[0]} table`}>
      <table>
        <thead><tr>{head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j}><Text>{cell}</Text></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
