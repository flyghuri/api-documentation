import { useEffect, useState } from 'react'
import { Auto, Moon, Sun } from './Icons'

const options = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'system', label: 'Auto', Icon: Auto },
  { value: 'dark', label: 'Dark', Icon: Moon },
]

const read = () => {
  try { return localStorage.getItem('theme') ?? 'system' } catch { return 'system' }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(read)

  useEffect(() => {
    try { localStorage.setItem('theme', theme) } catch { /* storage is blocked: keep it for this visit */ }
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])

  return (
    <div className="theme" role="group" aria-label="Theme">
      {options.map(({ value, label, Icon }) => (
        <button key={value} title={label} aria-label={label} aria-pressed={theme === value} onClick={() => setTheme(value)}>
          <Icon />
        </button>
      ))}
    </div>
  )
}
