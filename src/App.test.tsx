import { cleanup, render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { AxiosError, AxiosHeaders, type AxiosAdapter } from 'axios'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('./features/chat/ChatLayout', () => ({ ChatLayout: () => <p>chat screen</p> }))

/** Modüller oturumu açılışta localStorage'dan okuduğu için her testte yeniden yüklenir */
async function renderApp(adapter: AxiosAdapter) {
  vi.resetModules()
  const [{ default: App }, { store }, { apiClient }] = await Promise.all([
    import('./App'), import('./store'), import('./lib/api'),
  ])
  apiClient.defaults.adapter = adapter
  render(<Provider store={store}><App /></Provider>)
}

const respond = (status: number, data: unknown): AxiosAdapter => async (config) => {
  const response = { status, data, statusText: '', headers: new AxiosHeaders(), config }
  if (status >= 400) throw new AxiosError('fail', 'ERR', config, null, response)
  return response
}

beforeEach(() => {
  localStorage.clear()
  window.history.pushState(null, '', '/chat')
})
afterEach(cleanup)

it('sends guests to the login page', async () => {
  await renderApp(respond(500, {}))
  expect(await screen.findByRole('button', { name: 'Giriş Yap' })).toBeTruthy()
})

it('restores the user after a page refresh when only the token is stored', async () => {
  localStorage.setItem('authToken', 'token')
  await renderApp(respond(200, { user: { id: 1, username: 'ali' } }))
  expect(await screen.findByText('chat screen')).toBeTruthy()
  expect(JSON.parse(localStorage.getItem('authUser')!)).toEqual({ id: 1, username: 'ali' })
})

it('logs out when the stored token is no longer valid', async () => {
  localStorage.setItem('authToken', 'expired')
  await renderApp(respond(401, { error: 'Invalid token' }))
  expect(await screen.findByRole('button', { name: 'Giriş Yap' })).toBeTruthy()
  expect(localStorage.getItem('authToken')).toBeNull()
})

it('offers a retry instead of logging out when the server is unreachable', async () => {
  localStorage.setItem('authToken', 'token')
  await renderApp(async (config) => { throw new AxiosError('Network Error', 'ERR_NETWORK', config) })
  expect(await screen.findByRole('button', { name: 'Tekrar dene' })).toBeTruthy()
  expect(localStorage.getItem('authToken')).toBe('token')
})
