import { AlertCircle, Clock } from 'lucide-react'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Message } from '@/types'

interface MessageBubbleProps {
  message: Message
  isOwn: boolean
  onRetry: (message: Message) => void
}

export function MessageBubble({ message, isOwn, onRetry }: MessageBubbleProps) {
  const failed = message.delivery === 'failed'
  return (
    <div className={cn('flex flex-col', isOwn ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-4 py-2 shadow-sm md:max-w-md lg:max-w-lg',
          isOwn
            ? 'rounded-br-md bg-gradient-to-r from-blue-500 to-purple-600 text-white'
            : 'rounded-bl-md border border-slate-200/60 bg-white dark:border-slate-700/60 dark:bg-slate-800',
          message.delivery && 'opacity-70',
        )}
      >
        <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{message.body}</p>
        <p className={cn('mt-1 flex items-center justify-end gap-1 text-xs', isOwn ? 'text-white/80' : 'text-muted-foreground')}>
          {formatTime(message.createdAt)}
          {message.delivery === 'sending' && <Clock className="size-3" aria-label="Gönderiliyor" />}
        </p>
      </div>
      {failed && (
        <button
          type="button"
          onClick={() => onRetry(message)}
          className="mt-1 flex items-center gap-1 text-xs text-red-600 hover:underline dark:text-red-400"
        >
          <AlertCircle className="size-3" /> Gönderilemedi, tekrar dene
        </button>
      )}
    </div>
  )
}
