import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { config } from '../config'

const OFFSET = 110

export function Toc() {
  const [headings, setHeadings] = useState<{ id: string; text: string; level: number }[]>([])
  const [active, setActive] = useState('')

  useEffect(() => {
    const elements = [...document.querySelectorAll<HTMLElement>('main h2[id], main h3[id]')]
    setHeadings(elements.map((el) => ({ id: el.id, text: el.firstChild?.textContent ?? '', level: Number(el.tagName[1]) })))

    const update = () => {
      const atEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2
      const passed = elements.filter((el) => el.getBoundingClientRect().top <= OFFSET)
      setActive((atEnd ? elements.at(-1) : passed.at(-1) ?? elements[0])?.id ?? '')
    }
    update()
    addEventListener('scroll', update, { passive: true })
    return () => removeEventListener('scroll', update)
  }, [])

  return (
    <aside className="toc">
      <nav aria-labelledby="toc-title">
        <p id="toc-title">On This Page</p>
        {headings.map(({ id, text, level }) => (
          <Link key={id} to={`#${id}`} className={`toc-${level} ${id === active ? 'active' : ''}`}>{text}</Link>
        ))}
      </nav>
      <div className="toc-foot">
        <a href={`mailto:${config.supportEmail}?subject=API documentation feedback`}>Question? Give us feedback →</a>
      </div>
    </aside>
  )
}
