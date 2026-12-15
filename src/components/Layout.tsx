import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { config } from '../config'
import { nav, pages } from '../nav'
import { Chevron, Close, External, GitHub, Menu, Search, WhatsApp } from './Icons'
import { SearchDialog } from './SearchDialog'
import { ThemeToggle } from './ThemeToggle'
import { Toc } from './Toc'

const asset = (name: string) => import.meta.env.BASE_URL + name
const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K'

function Sidebar() {
  const [closed, setClosed] = useState<string[]>([])
  const { pathname } = useLocation()

  // Reopen a collapsed group when the reader lands on one of its pages.
  useEffect(() => {
    const group = pages.find((page) => page.path === pathname)?.group
    if (group) setClosed((list) => list.filter((title) => title !== group))
  }, [pathname])

  const toggle = (title: string) =>
    setClosed((list) => (list.includes(title) ? list.filter((t) => t !== title) : [...list, title]))

  return (
    <nav aria-label="Documentation">
      <NavLink to="/" end className="nav-link">Welcome</NavLink>
      {nav.map(({ title, items }) => {
        const open = !closed.includes(title)
        return (
          <div key={title}>
            <button className="nav-group" aria-expanded={open} onClick={() => toggle(title)}>
              {title}<Chevron className={open ? 'open' : ''} />
            </button>
            {open && (
              <div className="nav-items">
                {items.map((item) => <NavLink key={item.path} to={item.path} className="nav-link">{item.title}</NavLink>)}
              </div>
            )}
          </div>
        )
      })}
    </nav>
  )
}

function Pager({ pathname }: { pathname: string }) {
  const index = pages.findIndex((page) => page.path === pathname)
  if (index < 0) return null
  const previous = pages[index - 1]
  const next = pages[index + 1]
  return (
    <nav className="pager" aria-label="Previous and next page">
      {previous && <Link to={previous.path}><Chevron className="flip" />{previous.title}</Link>}
      {next && <Link to={next.path} className="next">{next.title}<Chevron /></Link>}
    </nav>
  )
}

export function Layout() {
  const { pathname, hash } = useLocation()
  const [menu, setMenu] = useState(false)
  const [searching, setSearching] = useState(false)
  const page = pages.find((item) => item.path === pathname)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearching((open) => !open)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    document.title = page ? `${page.title} – FlyGhuri API` : 'FlyGhuri API Documentation'
    setMenu(false)
  }, [page])

  useEffect(() => {
    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)))
    if (target) target.scrollIntoView()
    else scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="logo" aria-label="FlyGhuri API documentation home">
            <img className="light-only" src={asset('logo.png')} alt="" width="103" height="28" />
            <img className="dark-only" src={asset('logo-dark.png')} alt="" width="99" height="28" />
          </Link>
          <div className="navbar-links">
            <a className="wide-only" href={config.websiteUrl} target="_blank" rel="noreferrer">About <External /></a>
            <a className="wide-only" href={`mailto:${config.supportEmail}`}>Contact</a>
            <button className="search-button" onClick={() => setSearching(true)} aria-label="Search documentation">
              <span className="narrow-only"><Search /></span>
              <span className="wide-only">Search documentation…</span>
              <kbd className="wide-only">{shortcut}</kbd>
            </button>
            <ThemeToggle />
            {config.githubUrl && <a className="wide-only" href={config.githubUrl} target="_blank" rel="noreferrer" aria-label="GitHub"><GitHub /></a>}
            {config.whatsappUrl && <a href={config.whatsappUrl} target="_blank" rel="noreferrer" aria-label="WhatsApp"><WhatsApp /></a>}
            <button className="menu-button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu">
              {menu ? <Close /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      <div className={`container shell ${page ? '' : 'shell-home'}`}>
        <aside className={`sidebar ${menu ? 'sidebar-open' : ''}`}><Sidebar /></aside>
        <main id="content" tabIndex={-1}>
          {page && <div className="breadcrumb">{page.group}<Chevron /><span>{page.title}</span></div>}
          <Outlet />
          <Pager pathname={pathname} />
        </main>
        {page && <Toc key={pathname} />}
      </div>
      {searching && <SearchDialog onClose={() => setSearching(false)} />}
    </>
  )
}
