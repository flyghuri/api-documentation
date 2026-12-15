import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { search } from '../lib/search'
import { Search } from './Icons'

export function SearchDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const navigate = useNavigate()
  const results = search(query)

  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
  }, [])
  useEffect(() => {
    list.current?.children[selected]?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  const go = (path: string) => {
    onClose()
    navigate(path)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!results.length) return
    if (e.key === 'ArrowDown') setSelected((selected + 1) % results.length)
    else if (e.key === 'ArrowUp') setSelected((selected - 1 + results.length) % results.length)
    else if (e.key === 'Enter') go(results[selected].path)
    else return
    e.preventDefault()
  }

  return (
    <dialog ref={ref} className="search" aria-label="Search documentation" onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}>
      <div className="search-input">
        <Search />
        <input autoFocus value={query} placeholder="Search documentation…" aria-label="Search documentation"
          role="combobox" aria-expanded="true" aria-controls="search-results" aria-activedescendant={results.length ? `result-${selected}` : undefined}
          onKeyDown={onKeyDown} onChange={(e) => { setQuery(e.target.value); setSelected(0) }} />
        <kbd>Esc</kbd>
      </div>
      <ul ref={list} id="search-results" role="listbox">
        {results.map((result, i) => (
          <li key={result.path + result.title} id={`result-${i}`} role="option" aria-selected={i === selected}
            onMouseMove={() => setSelected(i)} onClick={() => go(result.path)}>
            <span className="search-title">{result.title}</span>
            <span className="search-page">{result.page}</span>
            {result.text && <span className="search-text">{result.text}</span>}
          </li>
        ))}
      </ul>
      {!results.length && <p className="search-empty">No results for “{query}”</p>}
    </dialog>
  )
}
