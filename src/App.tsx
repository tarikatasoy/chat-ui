import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Toaster } from 'sonner'
import { Button } from '@/components/ui/button'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/auth/RegisterPage'
import {
  logOut,
  restoreSession,
  selectCurrentToken,
  selectCurrentUser,
  selectRestoreFailed,
} from './features/auth/authSlice'
import { useAppDispatch, useAppSelector } from './store'

// Giriş sayfası, sohbet ekranının kodunu beklemeden açılsın
const ChatLayout = lazy(() => import('./features/chat/ChatLayout').then((m) => ({ default: m.ChatLayout })))

const FullPageSpinner = () => (
  <div className="flex h-dvh items-center justify-center">
    <Loader2 className="size-6 animate-spin text-blue-500" aria-label="Yükleniyor" />
  </div>
)

function PrivateRoute({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch()
  const token = useAppSelector(selectCurrentToken)
  const user = useAppSelector(selectCurrentUser)
  const restoreFailed = useAppSelector(selectRestoreFailed)
  const needsRestore = token !== null && user === null

  useEffect(() => {
    if (needsRestore) void dispatch(restoreSession())
  }, [needsRestore, dispatch])

  if (!token) return <Navigate to="/login" replace />
  if (user) return children
  if (!restoreFailed) return <FullPageSpinner />
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p>Sunucuya ulaşılamıyor.</p>
      <div className="flex gap-2">
        <Button onClick={() => void dispatch(restoreSession())}>Tekrar dene</Button>
        <Button variant="outline" onClick={() => dispatch(logOut())}>Çıkış yap</Button>
      </div>
    </div>
  )
}

function GuestRoute({ children }: { children: ReactNode }) {
  const token = useAppSelector(selectCurrentToken)
  return token ? <Navigate to="/chat" replace /> : children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
        <Route path="/chat" element={<PrivateRoute><Suspense fallback={<FullPageSpinner />}><ChatLayout /></Suspense></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/chat" replace />} />
      </Routes>
      <Toaster richColors position="top-center" />
    </BrowserRouter>
  )
}
