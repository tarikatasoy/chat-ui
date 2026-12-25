const time = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' })
const day = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' })
const dayWithYear = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatTime = (iso: string) => time.format(new Date(iso))

export function formatDay(iso: string, now = new Date()) {
  const date = new Date(iso)
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === now.toDateString()) return 'Bugün'
  if (date.toDateString() === yesterday.toDateString()) return 'Dün'
  return (date.getFullYear() === now.getFullYear() ? day : dayWithYear).format(date)
}

/** Bugünse saat, değilse gün */
export function formatWhen(iso: string, now = new Date()) {
  const label = formatDay(iso, now)
  return label === 'Bugün' ? formatTime(iso) : label
}
