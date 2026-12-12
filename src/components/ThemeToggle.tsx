import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

type Scheme = 'light' | 'dark'

function getSystemScheme(): Scheme {
  if (typeof window === 'undefined') return 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function getEffectiveScheme(): Scheme {
  if (typeof document === 'undefined') return 'dark'
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  const content = meta?.content ?? 'light dark'
  if (content === 'light' || content === 'dark') return content
  return getSystemScheme()
}

export function ThemeToggle() {
  const [effective, setEffective] = useState<Scheme>(() => getEffectiveScheme())

  useEffect(() => {
    const syncFromDomOrSystem = () => setEffective(getEffectiveScheme())

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', syncFromDomOrSystem)

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
        if (meta) meta.content = e.newValue ?? 'light dark'
        syncFromDomOrSystem()
      }
    }
    window.addEventListener('storage', onStorage)

    return () => {
      media.removeEventListener('change', syncFromDomOrSystem)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const handleToggle = () => {
    const current = getEffectiveScheme()
    const target: Scheme = current === 'dark' ? 'light' : 'dark'
    const system = getSystemScheme()
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')

    if (target === system) {
      try {
        localStorage.removeItem('color-scheme')
      } catch {}
      if (meta) meta.content = 'light dark'
    } else {
      try {
        localStorage.setItem('color-scheme', target)
      } catch {}
      if (meta) meta.content = target
    }

    setEffective(target)
  }

  return (
    <button
      type="button"
      className="pill-btn"
      onClick={handleToggle}
      aria-label={effective === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {effective === 'dark' ? (
        <Sun size={14} aria-hidden="true" />
      ) : (
        <Moon size={14} aria-hidden="true" />
      )}
      <span>{effective === 'dark' ? 'PAPER' : 'INK'}</span>
    </button>
  )
}
