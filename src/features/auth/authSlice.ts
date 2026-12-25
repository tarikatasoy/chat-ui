import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { isAxiosError } from 'axios'
import { apiClient } from '../../lib/api'
import type { RootState } from '../../store'
import type { User } from '../../types'

interface AuthState {
  user: User | null
  token: string | null
  /** Token var ama kullanıcı bilgisi henüz yüklenemedi */
  restoreFailed: boolean
}

const TOKEN_KEY = 'authToken'
const USER_KEY = 'authUser'

function readUser(): User | null {
  try {
    const user = JSON.parse(localStorage.getItem(USER_KEY) ?? 'null')
    return typeof user?.id === 'number' && typeof user?.username === 'string' ? user : null
  } catch {
    return null
  }
}

const readSession = (): AuthState => ({
  token: localStorage.getItem(TOKEN_KEY),
  user: readUser(),
  restoreFailed: false,
})

export function persistSession({ token, user }: AuthState) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
  if (token && user) localStorage.setItem(USER_KEY, JSON.stringify(user))
  else localStorage.removeItem(USER_KEY)
}

/** Token'ı olan ama kullanıcı bilgisi saklanmamış (eski sürümden kalan) oturumları tamamlar */
export const restoreSession = createAsyncThunk(
  'auth/restoreSession',
  async (_: void, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get<{ user: User }>('/auth/me')
      return data.user
    } catch (err) {
      // Yanıt geldiyse oturum kurtarılamaz; yanıt yoksa ağ sorunudur, tekrar denenebilir
      return rejectWithValue({ expired: isAxiosError(err) && !!err.response && err.response.status < 500 })
    }
  },
)

const authSlice = createSlice({
  name: 'auth',
  initialState: readSession,
  reducers: {
    setCredentials(_state, action: PayloadAction<{ user: User; token: string }>) {
      return { ...action.payload, restoreFailed: false }
    },
    logOut(): AuthState {
      return { user: null, token: null, restoreFailed: false }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.pending, (state) => {
        state.restoreFailed = false
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.user = action.payload
      })
      .addCase(restoreSession.rejected, (state, action) => {
        if ((action.payload as { expired: boolean } | undefined)?.expired) {
          return { user: null, token: null, restoreFailed: false }
        }
        state.restoreFailed = true
      })
  },
})

export const { setCredentials, logOut } = authSlice.actions
export default authSlice.reducer

export const selectCurrentUser = (state: RootState) => state.auth.user
export const selectCurrentToken = (state: RootState) => state.auth.token
export const selectRestoreFailed = (state: RootState) => state.auth.restoreFailed
