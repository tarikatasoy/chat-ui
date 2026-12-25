import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { apiClient } from '../../lib/api'
import type { RootState } from '../../store'
import type { Conversation, Message } from '../../types'
import { logOut } from '../auth/authSlice'

export const PAGE_SIZE = 50

export const fetchConversations = createAsyncThunk('chat/fetchConversations', async () => {
  const { data } = await apiClient.get<Conversation[]>('/conversations')
  return data
})

/** `before` verilmezse son sayfayı, verilirse o mesajdan öncekileri getirir */
export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async ({ conversationId, before }: { conversationId: number; before?: number }) => {
    const { data } = await apiClient.get<Message[]>(`/conversations/${conversationId}/messages`, {
      params: { limit: PAGE_SIZE, before },
    })
    return data
  },
)

interface ChatState {
  conversations: Conversation[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  activeConversationId: number | null
  messagesByConversation: Record<number, Message[] | undefined>
  /** Daha eski mesajı olan sohbetler */
  hasOlder: Record<number, boolean | undefined>
  messagesStatus: 'idle' | 'loading' | 'failed'
  typing: Record<number, boolean | undefined>
  /** Sohbet listesinden ayrı tutulur: liste ile çevrimiçi bilgisi farklı sırayla gelebilir */
  onlineUserIds: number[]
}

const initialState: ChatState = {
  conversations: [],
  status: 'idle',
  activeConversationId: null,
  messagesByConversation: {},
  hasOlder: {},
  messagesStatus: 'idle',
  typing: {},
  onlineUserIds: [],
}

const isLocal = (message: Message) => message.delivery !== undefined

/** Sunucudan gelen mesajlar id sırasında, onay bekleyenler en sonda */
function mergeMessages(...groups: Message[][]): Message[] {
  const byId = new Map<number, Message>()
  for (const message of groups.flat()) byId.set(message.id, message)
  const all = [...byId.values()]
  return [
    ...all.filter((m) => !isLocal(m)).sort((a, b) => a.id - b.id),
    ...all.filter(isLocal),
  ]
}

/** Sohbetin önizlemesini günceller ve listenin başına taşır */
function touchConversation(state: ChatState, message: Message) {
  const index = state.conversations.findIndex((c) => c.id === message.conversationId)
  if (index === -1) return
  const [conversation] = state.conversations.splice(index, 1)
  conversation.lastMessage = message
  state.conversations.unshift(conversation)
}

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setActiveConversation(state, action: PayloadAction<number | null>) {
      state.activeConversationId = action.payload
      state.messagesStatus = 'idle'
    },
    messageReceived(state, { payload: message }: PayloadAction<Message>) {
      const id = message.conversationId
      // Henüz açılmamış sohbetin geçmişi açılınca yüklenecek; tek mesajlık liste geçmiş sanılmasın
      const list = state.messagesByConversation[id]
      if (list) state.messagesByConversation[id] = mergeMessages(list, [message])
      delete state.typing[id]
      touchConversation(state, message)
    },
    /** Kullanıcı gönderdi, sunucu onayı bekleniyor. Yerel id'ler negatiftir. */
    messageQueued(state, { payload: message }: PayloadAction<Message>) {
      const id = message.conversationId
      const others = (state.messagesByConversation[id] ?? []).filter((m) => m.id !== message.id)
      state.messagesByConversation[id] = mergeMessages(others, [{ ...message, delivery: 'sending' }])
    },
    messageConfirmed(state, action: PayloadAction<{ localId: number; message: Message }>) {
      const { localId, message } = action.payload
      const id = message.conversationId
      const others = (state.messagesByConversation[id] ?? []).filter((m) => m.id !== localId)
      state.messagesByConversation[id] = mergeMessages(others, [message])
      touchConversation(state, message)
    },
    messageFailed(state, action: PayloadAction<{ localId: number; conversationId: number }>) {
      const { localId, conversationId } = action.payload
      const message = state.messagesByConversation[conversationId]?.find((m) => m.id === localId)
      if (message) message.delivery = 'failed'
    },
    setTyping(state, action: PayloadAction<{ conversationId: number; isTyping: boolean }>) {
      const { conversationId, isTyping } = action.payload
      if (isTyping) state.typing[conversationId] = true
      else delete state.typing[conversationId]
    },
    setOnlineUsers(state, action: PayloadAction<number[]>) {
      state.onlineUserIds = action.payload
    },
    setUserOnline(state, action: PayloadAction<{ userId: number; isOnline: boolean }>) {
      const { userId, isOnline } = action.payload
      state.onlineUserIds = state.onlineUserIds.filter((id) => id !== userId)
      if (isOnline) {
        state.onlineUserIds.push(userId)
        return
      }
      // Bağlantısı kopan kullanıcı "yazıyor" olarak takılı kalmasın
      for (const conversation of state.conversations) {
        if (conversation.participant.id === userId) delete state.typing[conversation.id]
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Aynı tarayıcıda başka biri giriş yaparsa öncekinin sohbetlerini görmemeli
      .addCase(logOut, () => initialState)
      .addCase(fetchConversations.pending, (state) => {
        if (state.status !== 'succeeded') state.status = 'loading'
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.conversations = action.payload
      })
      .addCase(fetchConversations.rejected, (state) => {
        if (state.status !== 'succeeded') state.status = 'failed'
      })
      .addCase(fetchMessages.pending, (state) => {
        state.messagesStatus = 'loading'
      })
      .addCase(fetchMessages.rejected, (state) => {
        state.messagesStatus = 'failed'
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        const { conversationId, before } = action.meta.arg
        const page = action.payload
        const current = state.messagesByConversation[conversationId] ?? []
        const lastId = page.at(-1)?.id ?? 0
        // Son sayfa yüklenirken eskiler atılır, yoksa uzun bir kopukluktan sonra arada boşluk kalır.
        // İstek yoldayken gelenler ve onay bekleyenler korunur.
        const keep = before === undefined ? current.filter((m) => isLocal(m) || m.id > lastId) : current
        state.messagesByConversation[conversationId] = mergeMessages(page, keep)
        state.hasOlder[conversationId] = page.length === PAGE_SIZE
        state.messagesStatus = 'idle'
      })
  },
})

export const {
  setActiveConversation,
  messageReceived,
  messageQueued,
  messageConfirmed,
  messageFailed,
  setTyping,
  setOnlineUsers,
  setUserOnline,
} = chatSlice.actions
export default chatSlice.reducer

const NO_MESSAGES: Message[] = []
const activeId = (state: RootState) => state.chat.activeConversationId ?? -1

export const selectConversations = (state: RootState) => state.chat.conversations
export const selectConversationsStatus = (state: RootState) => state.chat.status
export const selectActiveConversationId = (state: RootState) => state.chat.activeConversationId
export const selectActiveConversation = (state: RootState) =>
  state.chat.conversations.find((c) => c.id === state.chat.activeConversationId)
export const selectActiveMessages = (state: RootState) =>
  state.chat.messagesByConversation[activeId(state)] ?? NO_MESSAGES
export const selectActiveMessagesLoaded = (state: RootState) =>
  state.chat.hasOlder[activeId(state)] !== undefined
export const selectActiveHasOlder = (state: RootState) => state.chat.hasOlder[activeId(state)] ?? false
export const selectMessagesStatus = (state: RootState) => state.chat.messagesStatus
export const selectActiveTyping = (state: RootState) => state.chat.typing[activeId(state)] ?? false
export const selectOnlineUserIds = (state: RootState) => state.chat.onlineUserIds
