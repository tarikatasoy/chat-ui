import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import authReducer, { logOut, persistSession } from './features/auth/authSlice'
import chatReducer from './features/chat/chatSlice'
import friendsReducer from './features/friends/friendsSlice'
import { connectSession } from './lib/api'

const rootReducer = combineReducers({
  auth: authReducer,
  chat: chatReducer,
  friends: friendsReducer,
})

export type RootState = ReturnType<typeof rootReducer>

export const createStore = (preloadedState?: Partial<RootState>) =>
  configureStore({ reducer: rootReducer, preloadedState })

export const store = createStore()
export type AppDispatch = typeof store.dispatch

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()

let lastAuth = store.getState().auth
store.subscribe(() => {
  const { auth } = store.getState()
  if (auth !== lastAuth) {
    lastAuth = auth
    persistSession(auth)
  }
})

connectSession({
  getToken: () => store.getState().auth.token,
  onUnauthorized: () => store.dispatch(logOut()),
})
