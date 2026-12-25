import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getTheme, toggleTheme } from '@/lib/theme'

export function ThemeToggle() {
  const [theme, setTheme] = useState(getTheme)
  const label = theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'
  return (
    <Button variant="ghost" size="icon" title={label} aria-label={label} onClick={() => setTheme(toggleTheme())}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </Button>
  )
}
