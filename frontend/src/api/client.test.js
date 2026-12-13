import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('react-toastify', () => ({ toast: { error: vi.fn() } }))

const storage = {
  getItem: vi.fn(() => null),
  removeItem: vi.fn(),
  setItem: vi.fn(),
}
const assign = vi.fn()
let apiClient

beforeAll(async () => {
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('window', { location: { pathname: '/student', assign } })
  ;({ default: apiClient } = await import('./client.js'))
})

afterEach(() => {
  vi.clearAllMocks()
})

const unauthorizedAdapter = async (config) => {
  const error = new Error('Request failed with status code 401')
  error.config = config
  error.response = { status: 401, data: { message: 'Unauthorized' }, config }
  throw error
}

describe('401 response handling', () => {
  it('keeps auth failures on the login or signup page', async () => {
    await expect(apiClient.post('/auth/login', {}, { adapter: unauthorizedAdapter })).rejects.toThrow()

    expect(storage.removeItem).not.toHaveBeenCalled()
    expect(assign).not.toHaveBeenCalled()
  })

  it('clears the session and redirects for protected API failures', async () => {
    await expect(apiClient.get('/jobs/admin', { adapter: unauthorizedAdapter })).rejects.toThrow()

    expect(storage.removeItem).toHaveBeenNthCalledWith(1, 'hostel_user')
    expect(storage.removeItem).toHaveBeenNthCalledWith(2, 'hostel_access_token')
    expect(assign).toHaveBeenCalledWith('/login')
  })
})
