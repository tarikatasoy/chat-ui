import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface UserAvatarProps {
  username: string
  className?: string
  /** Verilirse köşede çevrimiçi/çevrimdışı noktası gösterilir */
  isOnline?: boolean
}

export function UserAvatar({ username, className, isOnline }: UserAvatarProps) {
  return (
    <div className="relative shrink-0">
      <Avatar className={className}>
        <AvatarImage
          src={`https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(username)}`}
          alt=""
        />
        <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-xs font-semibold text-white">
          {username.slice(0, 2).toLocaleUpperCase('tr-TR')}
        </AvatarFallback>
      </Avatar>
      {isOnline !== undefined && (
        <span
          title={isOnline ? 'Çevrimiçi' : 'Çevrimdışı'}
          className={cn(
            'absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-white dark:ring-slate-900',
            isOnline ? 'bg-emerald-500' : 'bg-slate-400',
          )}
        />
      )}
    </div>
  )
}
