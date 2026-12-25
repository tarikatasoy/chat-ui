import { useEffect, useRef, useState, type FormEvent } from 'react'
import { SendHorizonal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useChatSocket } from '@/context/socket'

const TYPING_IDLE_MS = 1000
const MAX_LENGTH = 4000

export function MessageComposer({ conversationId, onSend }: { conversationId: number; onSend: (body: string) => void }) {
  const { setTyping } = useChatSocket()
  const [text, setText] = useState('')
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const stopTyping = () => {
    if (idleTimer.current === null) return
    clearTimeout(idleTimer.current)
    idleTimer.current = null
    setTyping(conversationId, false)
  }

  // Yazarken başka sohbete geçilirse karşı tarafta "yazıyor" takılı kalmasın
  useEffect(
    () => () => {
      if (idleTimer.current === null) return
      clearTimeout(idleTimer.current)
      idleTimer.current = null
      setTyping(conversationId, false)
    },
    [conversationId, setTyping],
  )

  const handleChange = (value: string) => {
    setText(value)
    if (!value) return stopTyping()
    if (idleTimer.current === null) setTyping(conversationId, true)
    else clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(stopTyping, TYPING_IDLE_MS)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    stopTyping()
    onSend(body)
    setText('')
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-200/60 p-3 md:p-4 dark:border-slate-700/60">
      <Input
        autoFocus
        autoComplete="off"
        aria-label="Mesaj"
        placeholder="Bir mesaj yazın..."
        maxLength={MAX_LENGTH}
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        className="h-11 rounded-2xl bg-white/80 px-4 dark:bg-slate-800/80"
      />
      <Button
        type="submit"
        size="icon"
        aria-label="Gönder"
        disabled={!text.trim()}
        className="size-11 rounded-2xl bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700"
      >
        <SendHorizonal />
      </Button>
    </form>
  )
}
