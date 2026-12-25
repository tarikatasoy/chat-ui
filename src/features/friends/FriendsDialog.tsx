import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Check, Clock, Loader2, MessageCircle, Search, UserMinus, UserPlus, Users } from 'lucide-react'
import { toast } from 'sonner'
import { UserAvatar } from '@/components/UserAvatar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { apiClient, errorMessage } from '@/lib/api'
import { useAppDispatch, useAppSelector } from '@/store'
import type { User } from '@/types'
import { selectCurrentUser } from '../auth/authSlice'
import { fetchConversations, selectConversations, setActiveConversation } from '../chat/chatSlice'
import { fetchFriends, selectFriends } from './friendsSlice'

interface FriendsDialogProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}

function UserRow({ username, children }: { username: string; children?: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
      <UserAvatar username={username} />
      <span className="min-w-0 flex-1 truncate font-medium">{username}</span>
      {children}
    </li>
  )
}

const Empty = ({ children }: { children: ReactNode }) => (
  <div className="text-muted-foreground flex flex-col items-center gap-2 py-12 text-center text-sm">
    <Users className="size-10 opacity-30" />
    <p>{children}</p>
  </div>
)

export function FriendsDialog({ isOpen, onOpenChange }: FriendsDialogProps) {
  const dispatch = useAppDispatch()
  const me = useAppSelector(selectCurrentUser)
  const conversations = useAppSelector(selectConversations)
  const { friends, incoming, outgoing } = useAppSelector(selectFriends)
  const [tab, setTab] = useState('friends')
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState<User[] | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    if (isOpen) void dispatch(fetchFriends())
  }, [isOpen, dispatch])

  const search = async (username = query) => {
    setIsBusy(true)
    try {
      const { data } = await apiClient.get<User[]>('/friends/search', { params: { username: username.trim() } })
      setUsers(data)
    } catch (error) {
      toast.error(errorMessage(error, 'Kullanıcılar listelenemedi.'))
    } finally {
      setIsBusy(false)
    }
  }

  const changeTab = (next: string) => {
    setTab(next)
    if (next === 'discover' && users === null) void search('')
  }

  /** İşlemi yapar, sonucu bildirir ve listeleri tazeler */
  const run = async (action: () => Promise<unknown>, success: string, failure = 'İşlem başarısız oldu.') => {
    setIsBusy(true)
    try {
      await action()
      toast.success(success)
    } catch (error) {
      toast.error(errorMessage(error, failure))
    } finally {
      setIsBusy(false)
      void dispatch(fetchFriends())
      void dispatch(fetchConversations())
    }
  }

  const openChat = (friendId: number) => {
    const conversation = conversations.find((c) => c.participant.id === friendId)
    if (!conversation) return void toast.error('Bu arkadaşınla henüz bir sohbet yok.')
    dispatch(setActiveConversation(conversation.id))
    onOpenChange(false)
  }

  const removeFriend = (friend: User) => {
    if (!window.confirm(`${friend.username} arkadaşlıktan çıkarılsın mı?`)) return
    void run(() => apiClient.delete(`/friends/${friend.id}`), `${friend.username} arkadaşlıktan çıkarıldı`)
  }

  const renderDiscoverAction = (user: User) => {
    if (friends.some((f) => f.id === user.id)) {
      return <span className="flex items-center gap-1 text-sm text-emerald-600"><Check className="size-4" /> Arkadaş</span>
    }
    if (outgoing.some((r) => r.userAId === user.id || r.userBId === user.id)) {
      return <span className="flex items-center gap-1 text-sm text-amber-600"><Clock className="size-4" /> Bekliyor</span>
    }
    if (incoming.some((r) => r.requestedById === user.id)) {
      return <Button size="sm" variant="outline" onClick={() => setTab('requests')}>İsteği gör</Button>
    }
    return (
      <Button
        size="sm"
        disabled={isBusy}
        onClick={() => void run(
          () => apiClient.post('/friends/request', { toUsername: user.username }),
          `${user.username} kullanıcısına istek gönderildi`,
          'İstek gönderilemedi.',
        )}
      >
        <UserPlus /> Ekle
      </Button>
    )
  }

  const list = 'scrollbar-thin min-h-0 flex-1 overflow-y-auto'

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(600px,90dvh)] flex-col sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Arkadaşlar</DialogTitle>
          <DialogDescription>Arkadaşlarını yönet veya yeni insanlar keşfet.</DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={changeTab} className="min-h-0 flex-1">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="friends">Arkadaşlarım</TabsTrigger>
            <TabsTrigger value="requests">
              İstekler
              {incoming.length > 0 && (
                <span className="rounded-full bg-blue-500 px-1.5 text-xs text-white">{incoming.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="discover">Keşfet</TabsTrigger>
          </TabsList>

          <TabsContent value="friends" className={list}>
            {friends.length === 0 ? <Empty>Listen boş. Keşfet sekmesinden arkadaş ekleyebilirsin.</Empty> : (
              <ul className="space-y-2">
                {friends.map((friend) => (
                  <UserRow key={friend.id} username={friend.username}>
                    <Button variant="ghost" size="icon" title="Mesaj yaz" aria-label={`${friend.username} ile sohbeti aç`} onClick={() => openChat(friend.id)}>
                      <MessageCircle />
                    </Button>
                    <Button variant="ghost" size="icon" title="Arkadaşlıktan çıkar" aria-label={`${friend.username} arkadaşlıktan çıkar`} disabled={isBusy} onClick={() => removeFriend(friend)}>
                      <UserMinus className="text-red-500" />
                    </Button>
                  </UserRow>
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="requests" className={list}>
            {incoming.length + outgoing.length === 0 && <Empty>Bekleyen istek yok.</Empty>}
            <ul className="space-y-2">
              {incoming.map((request) => {
                const from = request.requester ?? (request.userAId === me?.id ? request.userB : request.userA)
                return (
                  <UserRow key={request.id} username={from.username}>
                    <Button size="sm" disabled={isBusy} onClick={() => void run(() => apiClient.post(`/friends/request/${request.id}/accept`), `${from.username} artık arkadaşın`)}>
                      Kabul et
                    </Button>
                    <Button size="sm" variant="ghost" disabled={isBusy} onClick={() => void run(() => apiClient.post(`/friends/request/${request.id}/decline`), 'İstek reddedildi')}>
                      Reddet
                    </Button>
                  </UserRow>
                )
              })}
              {outgoing.map((request) => (
                <UserRow key={request.id} username={(request.userAId === me?.id ? request.userB : request.userA).username}>
                  <span className="text-sm text-amber-600">Yanıt bekleniyor</span>
                </UserRow>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="discover" className="flex min-h-0 flex-1 flex-col gap-3">
            <form
              className="flex gap-2 p-0.5"
              onSubmit={(e: FormEvent) => {
                e.preventDefault()
                void search()
              }}
            >
              <div className="relative flex-1">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input type="search" aria-label="Kullanıcı ara" placeholder="Kullanıcı ara..." className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <Button type="submit" variant="secondary" disabled={isBusy}>
                {isBusy ? <Loader2 className="animate-spin" /> : 'Ara'}
              </Button>
            </form>
            <div className={list}>
              {users?.length === 0 && <Empty>Kullanıcı bulunamadı.</Empty>}
              <ul className="space-y-2">
                {users?.map((user) => (
                  <UserRow key={user.id} username={user.username}>{renderDiscoverAction(user)}</UserRow>
                ))}
              </ul>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
