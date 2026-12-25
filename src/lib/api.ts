import axios, { isAxiosError } from 'axios'
import { API_URL } from './config'

export const apiClient = axios.create({ baseURL: `${API_URL}/api`, timeout: 15_000 })

interface SessionHooks {
  getToken: () => string | null
  onUnauthorized: () => void
}

// Store bu dosyayı kullandığı için bağlantı ters yönden kurulur (döngüsel import olmasın)
let session: SessionHooks = { getToken: () => null, onUnauthorized: () => {} }
export const connectSession = (hooks: SessionHooks) => {
  session = hooks
}

apiClient.interceptors.request.use((config) => {
  const token = session.getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

apiClient.interceptors.response.use(undefined, (error: unknown) => {
  if (isSessionExpired(error)) session.onUnauthorized()
  return Promise.reject(error)
})

function isSessionExpired(error: unknown) {
  if (!isAxiosError(error) || !error.response) return false
  // Giriş formundaki 401 "yanlış şifre" demektir, oturumun bittiği anlamına gelmez
  if (/\/auth\/(login|register)$/.test(error.config?.url ?? '')) return false
  const { status, data } = error.response
  return status === 401 || (status === 403 && data?.error === 'Invalid token')
}

const MESSAGES: Record<string, string> = {
  'Invalid credentials': 'Email veya şifre hatalı.',
  'email or username already in use': 'Bu email veya kullanıcı adı zaten kayıtlı.',
  'User exists or invalid data': 'Bu email veya kullanıcı adı zaten kayıtlı.',
  'invalid email': 'Geçerli bir email adresi girin.',
  'too many attempts': 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin.',
  'already pending': 'Bu kullanıcıyla zaten bekleyen bir istek var.',
  'already friends': 'Zaten arkadaşsınız.',
  'invalid target': 'Bu kullanıcıya istek gönderilemez.',
}

/** Backend hatasını kullanıcıya gösterilecek Türkçe metne çevirir */
export function errorMessage(error: unknown, fallback: string): string {
  if (!isAxiosError(error)) return fallback
  if (!error.response) return 'Sunucuya ulaşılamıyor. Bağlantınızı kontrol edin.'
  return MESSAGES[error.response.data?.error] ?? fallback
}
