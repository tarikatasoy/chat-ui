import { describe, expect, it } from 'vitest'
import type { Conversation, Message } from '../../types'
import { logOut } from '../auth/authSlice'
import reducer, {
  fetchConversations,
  fetchMessages,
  messageConfirmed,
  messageFailed,
  messageQueued,
  messageReceived,
  PAGE_SIZE,
  setOnlineUsers,
  setTyping,
  setUserOnline,
} from './chatSlice'

const init = () => reducer(undefined, { type: '@@init' })
const msg = (id: number, conversationId = 1): Message => ({
  id, body: `m${id}`, userId: 7, conversationId, createdAt: '2026-01-01T10:00:00Z',
})
const conv = (id: number, userId: number): Conversation => ({
  id, participant: { id: userId, username: `u${userId}` }, lastMessage: null,
})
const loaded = (messages: Message[], before?: number) =>
  fetchMessages.fulfilled(messages, 'req', { conversationId: 1, before })
const ids = (state: ReturnType<typeof init>) => state.messagesByConversation[1]?.map((m) => m.id)

describe('sending', () => {
  it('replaces the local copy with the confirmed message', () => {
    let state = reducer(init(), loaded([msg(1)]))
    state = reducer(state, messageQueued(msg(-1)))
    expect(state.messagesByConversation[1]?.at(-1)?.delivery).toBe('sending')
    state = reducer(state, messageConfirmed({ localId: -1, message: msg(2) }))
    expect(ids(state)).toEqual([1, 2])
    expect(state.messagesByConversation[1]?.at(-1)?.delivery).toBeUndefined()
  })

  it('does not duplicate when the server also echoes the message (old backend)', () => {
    let state = reducer(init(), loaded([]))
    state = reducer(state, messageQueued(msg(-1)))
    state = reducer(state, messageReceived(msg(5)))
    state = reducer(state, messageConfirmed({ localId: -1, message: msg(5) }))
    expect(ids(state)).toEqual([5])
  })

  it('keeps failed messages at the end, also after a reload', () => {
    let state = reducer(init(), messageQueued(msg(-1)))
    state = reducer(state, messageFailed({ localId: -1, conversationId: 1 }))
    state = reducer(state, loaded([msg(1), msg(2)]))
    expect(ids(state)).toEqual([1, 2, -1])
    expect(state.messagesByConversation[1]?.at(-1)?.delivery).toBe('failed')
  })
})

describe('history', () => {
  it('prepends older pages and knows when there are more', () => {
    const page = Array.from({ length: PAGE_SIZE }, (_, i) => msg(100 + i))
    let state = reducer(init(), loaded(page))
    expect(state.hasOlder[1]).toBe(true)
    state = reducer(state, loaded([msg(98), msg(99)], 100))
    expect(ids(state)?.slice(0, 3)).toEqual([98, 99, 100])
    expect(state.hasOlder[1]).toBe(false)
  })

  it('leaves no gap after a long disconnect but keeps what arrived meanwhile', () => {
    let state = reducer(init(), loaded([msg(1), msg(2)]))
    state = reducer(state, messageReceived(msg(203)))
    state = reducer(state, loaded([msg(201), msg(202)]))
    expect(ids(state)).toEqual([201, 202, 203])
  })
})

it('a new message moves its conversation to the top and updates the preview', () => {
  let state = reducer(init(), fetchConversations.fulfilled([conv(1, 10), conv(2, 20)], 'req'))
  state = reducer(state, messageReceived(msg(9, 2)))
  expect(state.conversations.map((c) => c.id)).toEqual([2, 1])
  expect(state.conversations[0].lastMessage?.id).toBe(9)
})

it('presence survives being received before the conversation list', () => {
  let state = reducer(init(), setOnlineUsers([10]))
  state = reducer(state, fetchConversations.fulfilled([conv(1, 10)], 'req'))
  expect(state.onlineUserIds).toEqual([10])
})

it('typing indicator is cleared when the user goes offline', () => {
  let state = reducer(init(), fetchConversations.fulfilled([conv(1, 10)], 'req'))
  state = reducer(state, setTyping({ conversationId: 1, isTyping: true }))
  state = reducer(state, setUserOnline({ userId: 10, isOnline: false }))
  expect(state.typing[1]).toBeUndefined()
})

it('logging out forgets all chats', () => {
  let state = reducer(init(), loaded([msg(1)]))
  state = reducer(state, logOut())
  expect(state).toEqual(init())
})
