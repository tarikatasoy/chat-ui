import { useState } from 'react'
import { Loader2, LogOut, MessageCircle, Search, Users } from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeToggle'
import { UserAvatar } from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useChatSocket } from '@/context/socket'
import { cn } from '@/lib/utils'
import { useAppDispatch, useAppSelector } from '@/store'
import { logOut, selectCurrentUser } from '../auth/authSlice'
import { FriendsDialog } from '../friends/FriendsDialog'
import { selectIncomingCount } from '../friends/friendsSlice'
import {
  fetchConversations,
  selectActiveConversationId,
  selectConversations,
  selectConversationsStatus,
  selectOnlineUserIds,
  setActiveConversation,
} from './chatSlice'
import { ConversationItem } from './ConversationItem'

export function Sidebar({ className }: { className?: string }) {
  const dispatch = useAppDispatch()
  const { isConnected } = useChatSocket()
  const user = useAppSelector(selectCurrentUser)
  const conversations = useAppSelector(selectConversations)
  const status = useAppSelector(selectConversationsStatus)
  const activeId = useAppSelector(selectActiveConversationId)
  const onlineIds = useAppSelector(selectOnlineUserIds)
  const incomingCount = useAppSelector(selectIncomingCount)
  const [query, setQuery] = useState('')
  const [isFriendsOpen, setIsFriendsOpen] = useState(false)

  const lower = (text: string) => text.toLocaleLowerCase('tr-TR')
  const filtered = conversations.filter((c) => lower(c.participant.username).includes(lower(query.trim())))
  const username = user?.username ?? ''

  return (
    <aside className={cn('flex w-full shrink-0 flex-col border-r border-slate-200/60 md:w-80 lg:w-96 dark:border-slate-700/60', className)}>
      <FriendsDialog isOpen={isFriendsOpen} onOpenChange={setIsFriendsOpen} />

      <header className="flex items-center gap-3 border-b border-slate-200/60 p-4 dark:border-slate-700/60">
        <UserAvatar username={username} isOnline={isConnected} className="size-10" />
        <p className="min-w-0 flex-1 truncate font-bold">{username}</p>
        <ThemeToggle />
        <Button variant="ghost" size="icon" title="Çıkış yap" aria-label="Çıkış yap" onClick={() => dispatch(logOut())}>
          <LogOut className="text-red-500" />
        </Button>
      </header>

      <div className="space-y-3 p-4">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            aria-label="Sohbet ara"
            placeholder="Sohbet ara..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 rounded-xl bg-white/60 pl-10 dark:bg-slate-800/60"
          />
        </div>
        <Button
          onClick={() => setIsFriendsOpen(true)}
          className="h-10 w-full rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700"
        >
          <Users /> Arkadaşlar ve yeni sohbet
          {incomingCount > 0 && (
            <span aria-label={`${incomingCount} yeni istek`} className="rounded-full bg-white px-1.5 text-xs font-bold text-blue-600">
              {incomingCount}
            </span>
          )}
        </Button>
      </div>

      <nav aria-label="Sohbetler" className="scrollbar-thin flex-1 space-y-1 overflow-y-auto px-4 pb-4">
        {filtered.map((conversation) => (
          <ConversationItem
            key={conversation.id}
            conversation={conversation}
            isActive={conversation.id === activeId}
            isOnline={onlineIds.includes(conversation.participant.id)}
            onSelect={(id) => dispatch(setActiveConversation(id))}
          />
        ))}
        {filtered.length === 0 && (
          <div className="text-muted-foreground flex flex-col items-center gap-3 py-12 text-center text-sm">
            {status === 'loading' || status === 'idle' ? (
              <Loader2 className="size-6 animate-spin" aria-label="Yükleniyor" />
            ) : status === 'failed' ? (
              <>
                <p>Sohbetler yüklenemedi.</p>
                <Button variant="outline" size="sm" onClick={() => void dispatch(fetchConversations())}>Tekrar dene</Button>
              </>
            ) : (
              <>
                <MessageCircle className="size-10 opacity-50" />
                <p>{query ? 'Aramanla eşleşen sohbet yok.' : 'Henüz sohbet yok. Arkadaş ekleyerek başla.'}</p>
              </>
            )}
          </div>
        )}
      </nav>
    </aside>
  )
}
