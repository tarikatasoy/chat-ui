import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiClient } from '../../lib/api'
import type { RootState } from '../../store'
import type { FriendRequest, User } from '../../types'
import { logOut } from '../auth/authSlice'

interface FriendsState {
  friends: User[]
  incoming: FriendRequest[]
  outgoing: FriendRequest[]
}

export const fetchFriends = createAsyncThunk('friends/fetch', async (): Promise<FriendsState> => {
  const [friends, incoming, outgoing] = await Promise.all([
    apiClient.get<User[]>('/friends'),
    apiClient.get<FriendRequest[]>('/friends/requests/incoming'),
    apiClient.get<FriendRequest[]>('/friends/requests/outgoing'),
  ])
  return { friends: friends.data, incoming: incoming.data, outgoing: outgoing.data }
})

const initialState: FriendsState = { friends: [], incoming: [], outgoing: [] }

const friendsSlice = createSlice({
  name: 'friends',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(logOut, () => initialState)
      .addCase(fetchFriends.fulfilled, (_state, action) => action.payload)
  },
})

export default friendsSlice.reducer
export const selectFriends = (state: RootState) => state.friends
export const selectIncomingCount = (state: RootState) => state.friends.incoming.length
