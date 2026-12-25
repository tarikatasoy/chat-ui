import { WifiOff } from 'lucide-react'
import { SocketProvider } from '@/context/SocketContext'
import { useChatSocket } from '@/context/socket'
import { cn } from '@/lib/utils'
import { useAppSelector } from '@/store'
import { selectActiveConversation } from './chatSlice'
import { ConversationWindow } from './ConversationWindow'
import { Sidebar } from './Sidebar'

function ConnectionBanner() {
  const { isConnected } = useChatSocket()
  if (isConnected) return null
  return (
    <p role="status" className="flex items-center justify-center gap-2 bg-amber-500 px-4 py-1.5 text-sm font-medium text-white">
      <WifiOff className="size-4" /> Bağlantı koptu, yeniden bağlanılıyor…
    </p>
  )
}

export function ChatLayout() {
  const conversation = useAppSelector(selectActiveConversation)
  return (
    <SocketProvider>
      <div className="flex h-dvh bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 md:p-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white/80 shadow-2xl md:rounded-2xl md:border md:border-white/20 dark:bg-slate-900/80 dark:md:border-slate-700/50">
          <ConnectionBanner />
          {/* Telefonda tek panel görünür: ya liste ya sohbet */}
          <div className="flex min-h-0 flex-1">
            <Sidebar className={cn(conversation && 'hidden md:flex')} />
            {/* key: sohbet değişince yazılan taslak ve kaydırma konumu sıfırlansın */}
            <ConversationWindow key={conversation?.id} className={cn(!conversation && 'hidden md:flex')} />
          </div>
        </div>
      </div>
    </SocketProvider>
  )
}
