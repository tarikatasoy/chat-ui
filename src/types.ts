export interface User {
  id: number
  username: string
  email?: string
}

export interface Message {
  id: number
  body: string
  userId: number
  conversationId: number
  createdAt: string
  /** Yalnızca sunucu henüz onaylamadığı yerel mesajlarda bulunur */
  delivery?: 'sending' | 'failed'
}

export interface Conversation {
  id: number
  participant: Pick<User, 'id' | 'username'>
  lastMessage: Message | null
}

export interface FriendRequest {
  id: number
  userAId: number
  userBId: number
  requestedById: number
  userA: User
  userB: User
  requester?: User
}
