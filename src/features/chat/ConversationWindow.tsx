import { Fragment, useEffect, useLayoutEffect, useRef } from 'react'
import { ArrowLeft, Loader2, MessageCircle } from 'lucide-react'
import { UserAvatar } from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import { useChatSocket } from '@/context/socket'
import { formatDay } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAppDispatch, useAppSelector } from '@/store'
import { selectCurrentUser } from '../auth/authSlice'
import {
  fetchMessages,
  selectActiveConversation,
  selectActiveHasOlder,
  selectActiveMessages,
  selectActiveMessagesLoaded,
  selectActiveTyping,
  selectMessagesStatus,
  selectOnlineUserIds,
  setActiveConversation,
} from './chatSlice'
import { MessageBubble } from './MessageBubble'
import { MessageComposer } from './MessageComposer'

/** Altta bu kadar piksel içindeysek yeni mesaj gelince aşağı kaydır */
const STICK_TO_BOTTOM_PX = 120

export function ConversationWindow({ className }: { className?: string }) {
  const dispatch = useAppDispatch()
  const { sendMessage } = useChatSocket()
  const myId = useAppSelector(selectCurrentUser)?.id
  const conversation = useAppSelector(selectActiveConversation)
  const messages = useAppSelector(selectActiveMessages)
  const isLoaded = useAppSelector(selectActiveMessagesLoaded)
  const hasOlder = useAppSelector(selectActiveHasOlder)
  const status = useAppSelector(selectMessagesStatus)
  const isTyping = useAppSelector(selectActiveTyping)
  const onlineIds = useAppSelector(selectOnlineUserIds)

  const listRef = useRef<HTMLDivElement>(null)
  /** Son çizimdeki en alttan uzaklık; eski mesajlar yüklenince de görünen yer sabit kalır */
  const distanceFromBottom = useRef(0)
  const lastMessageId = useRef<number | undefined>(undefined)
  const conversationId = conversation?.id

  useEffect(() => {
    if (conversationId !== undefined) void dispatch(fetchMessages({ conversationId }))
  }, [conversationId, dispatch])

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const last = messages.at(-1)
    const sentByMe = last?.id !== lastMessageId.current && last?.delivery === 'sending'
    lastMessageId.current = last?.id
    if (sentByMe || distanceFromBottom.current < STICK_TO_BOTTOM_PX) distanceFromBottom.current = 0
    list.scrollTop = list.scrollHeight - list.clientHeight - distanceFromBottom.current
  }, [messages])

  const panel = cn('flex min-w-0 flex-1 flex-col', className)

  if (!conversation) {
    return (
      <main className={cn(panel, 'items-center justify-center gap-4 p-6 text-center')}>
        <div className="flex size-24 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-purple-500 shadow-lg shadow-blue-500/25">
          <MessageCircle className="size-12 text-white" />
        </div>
        <h2 className="text-xl font-semibold">Hoş geldiniz!</h2>
        <p className="text-muted-foreground max-w-md">
          Sohbet etmeye başlamak için soldan bir konuşma seçin veya yeni bir arkadaş ekleyin.
        </p>
      </main>
    )
  }

  const { participant } = conversation
  const isOnline = onlineIds.includes(participant.id)

  return (
    <main className={panel}>
      <header className="flex items-center gap-3 border-b border-slate-200/60 p-3 md:p-4 dark:border-slate-700/60">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Sohbetlere dön"
          onClick={() => dispatch(setActiveConversation(null))}
        >
          <ArrowLeft />
        </Button>
        <UserAvatar username={participant.username} isOnline={isOnline} className="size-10" />
        <div className="min-w-0">
          <p className="truncate font-bold">{participant.username}</p>
          <p className={cn('text-sm', isTyping ? 'text-blue-600 dark:text-blue-400' : 'text-muted-foreground')}>
            {isTyping ? 'yazıyor...' : isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}
          </p>
        </div>
      </header>

      <div
        ref={listRef}
        onScroll={(e) => {
          const { scrollHeight, clientHeight, scrollTop } = e.currentTarget
          distanceFromBottom.current = scrollHeight - clientHeight - scrollTop
        }}
        className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-4 md:p-6"
      >
        {hasOlder && (
          <div className="text-center">
            <Button
              variant="outline"
              size="sm"
              disabled={status === 'loading'}
              onClick={() => void dispatch(fetchMessages({ conversationId: conversation.id, before: messages[0]?.id }))}
            >
              {status === 'loading' && <Loader2 className="animate-spin" />}
              Daha eski mesajlar
            </Button>
          </div>
        )}

        {messages.map((message, index) => {
          const day = formatDay(message.createdAt)
          const isNewDay = index === 0 || formatDay(messages[index - 1].createdAt) !== day
          return (
            <Fragment key={message.id}>
              {isNewDay && <p className="text-muted-foreground py-2 text-center text-xs font-medium">{day}</p>}
              <MessageBubble
                message={message}
                isOwn={message.userId === myId}
                onRetry={(failed) => sendMessage(failed.conversationId, failed.body, failed.id)}
              />
            </Fragment>
          )
        })}

        {messages.length === 0 && (
          <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-3 text-center">
            {status === 'failed' ? (
              <>
                <p>Mesajlar yüklenemedi.</p>
                <Button variant="outline" size="sm" onClick={() => void dispatch(fetchMessages({ conversationId: conversation.id }))}>
                  Tekrar dene
                </Button>
              </>
            ) : isLoaded ? (
              <p>Henüz mesaj yok. İlk mesajı göndererek sohbeti başlatın!</p>
            ) : (
              <Loader2 className="size-6 animate-spin" aria-label="Yükleniyor" />
            )}
          </div>
        )}
      </div>

      <MessageComposer conversationId={conversation.id} onSend={(body) => sendMessage(conversation.id, body)} />
    </main>
  )
}
