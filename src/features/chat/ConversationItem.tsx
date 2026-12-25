import { UserAvatar } from '@/components/UserAvatar'
import { formatWhen } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Conversation } from '@/types'

interface ConversationItemProps {
  conversation: Conversation
  isActive: boolean
  isOnline: boolean
  onSelect: (id: number) => void
}

export function ConversationItem({ conversation, isActive, isOnline, onSelect }: ConversationItemProps) {
  const { participant, lastMessage } = conversation
  return (
    <button
      type="button"
      aria-current={isActive}
      onClick={() => onSelect(conversation.id)}
      className={cn(
        'flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors',
        isActive
          ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/25'
          : 'hover:bg-slate-100 dark:hover:bg-slate-800/60',
      )}
    >
      <UserAvatar username={participant.username} isOnline={isOnline} className="size-10" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate font-semibold">{participant.username}</span>
          {lastMessage && (
            <span className={cn('shrink-0 text-xs', isActive ? 'text-white/80' : 'text-muted-foreground')}>
              {formatWhen(lastMessage.createdAt)}
            </span>
          )}
        </span>
        <span className={cn('block truncate text-sm', isActive ? 'text-white/80' : 'text-muted-foreground')}>
          {lastMessage?.body ?? 'Henüz mesaj yok'}
        </span>
      </span>
    </button>
  )
}
