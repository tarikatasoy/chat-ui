import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { io, type Socket } from 'socket.io-client'
import { toast } from 'sonner'
import { logOut, selectCurrentToken, selectCurrentUser } from '../features/auth/authSlice'
import {
  fetchConversations,
  fetchMessages,
  messageConfirmed,
  messageFailed,
  messageQueued,
  messageReceived,
  setOnlineUsers,
  setTyping,
  setUserOnline,
} from '../features/chat/chatSlice'
import { fetchFriends } from '../features/friends/friendsSlice'
import { API_URL } from '../lib/config'
import { store, useAppDispatch, useAppSelector } from '../store'
import type { Message, User } from '../types'
import { SocketContext, type ChatSocket } from './socket'

const ACK_TIMEOUT = 10_000

type SendAck = { ok: true; message: Message } | { ok: false; error: string }

// Yerel mesaj id'leri negatiftir, sunucununkilerle asla çakışmaz
let nextLocalId = -1

export function SocketProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch()
  const token = useAppSelector(selectCurrentToken)
  const myId = useAppSelector(selectCurrentUser)?.id
  const socketRef = useRef<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(true)

  useEffect(() => {
    if (!token) return
    const socket = io(API_URL, { auth: { token } })
    socketRef.current = socket

    // İlk bağlantıda ve her yeniden bağlanmada: kopukken kaçırılanları tamamla
    socket.on('connect', () => {
      setIsConnected(true)
      void dispatch(fetchConversations())
      void dispatch(fetchFriends())
      const conversationId = store.getState().chat.activeConversationId
      if (conversationId !== null) void dispatch(fetchMessages({ conversationId }))
    })
    socket.on('disconnect', () => setIsConnected(false))
    socket.on('connect_error', (error) => {
      setIsConnected(false)
      if (error.message.startsWith('Authentication error')) {
        dispatch(logOut())
        toast.error('Oturumun süresi doldu, tekrar giriş yap.')
      }
    })

    socket.on('message:new', (message: Message) => {
      const known = store.getState().chat.conversations.some((c) => c.id === message.conversationId)
      dispatch(messageReceived(message))
      if (!known) void dispatch(fetchConversations())
    })

    socket.on('friends:online', (ids: number[]) => dispatch(setOnlineUsers(ids)))
    socket.on('user:online', ({ id }: { id: number }) => dispatch(setUserOnline({ userId: id, isOnline: true })))
    socket.on('user:offline', ({ id }: { id: number }) => dispatch(setUserOnline({ userId: id, isOnline: false })))

    const onTyping = (isTyping: boolean) => (event: { conversationId: number; userId?: number }) => {
      if (event.userId === myId) return // başka sekmemde ben yazıyorum
      dispatch(setTyping({ conversationId: event.conversationId, isTyping }))
    }
    socket.on('typing:start', onTyping(true))
    socket.on('typing:stop', onTyping(false))

    socket.on('friend_request:new', ({ from }: { from: User }) => {
      toast.info(`${from.username} sana arkadaşlık isteği gönderdi`)
      void dispatch(fetchFriends())
    })
    socket.on('friend_request:accepted', ({ acceptedBy }: { acceptedBy: User }) => {
      toast.success(`${acceptedBy.username} arkadaşlık isteğini kabul etti`)
      void dispatch(fetchFriends())
      void dispatch(fetchConversations())
    })

    return () => {
      socket.close()
      socketRef.current = null
    }
  }, [token, myId, dispatch])

  const sendMessage = useCallback<ChatSocket['sendMessage']>(
    (conversationId, body, retryOf) => {
      if (myId === undefined) return
      const localId = retryOf ?? nextLocalId--
      dispatch(messageQueued({ id: localId, body, userId: myId, conversationId, createdAt: new Date().toISOString() }))

      const fail = () => dispatch(messageFailed({ localId, conversationId }))
      const socket = socketRef.current
      if (!socket) return void fail()
      // Süre dolduğunda henüz yola çıkmamış paket kuyruktan da silinir, sonradan kendiliğinden gitmez
      socket
        .timeout(ACK_TIMEOUT)
        .emit('message:send', { convId: conversationId, body }, (error: Error | null, ack?: SendAck) => {
          if (error || !ack?.ok) fail()
          else dispatch(messageConfirmed({ localId, message: ack.message }))
        })
    },
    [dispatch, myId],
  )

  const setTypingState = useCallback<ChatSocket['setTyping']>((conversationId, isTyping) => {
    // volatile: bağlantı yokken biriktirme, "yazıyor" bilgisi sonradan gönderilince anlamsız
    socketRef.current?.volatile.emit(isTyping ? 'typing:start' : 'typing:stop', { convId: conversationId })
  }, [])

  const value = useMemo(
    () => ({ isConnected, sendMessage, setTyping: setTypingState }),
    [isConnected, sendMessage, setTypingState],
  )
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}
