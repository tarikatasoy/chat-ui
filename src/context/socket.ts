import { createContext, useContext } from 'react'

export interface ChatSocket {
  isConnected: boolean
  /** `retryOf`: gönderilemeyen yerel mesajın id'si */
  sendMessage: (conversationId: number, body: string, retryOf?: number) => void
  setTyping: (conversationId: number, isTyping: boolean) => void
}

export const SocketContext = createContext<ChatSocket | null>(null)

export function useChatSocket(): ChatSocket {
  const socket = useContext(SocketContext)
  if (!socket) throw new Error('useChatSocket must be used inside <SocketProvider>')
  return socket
}
