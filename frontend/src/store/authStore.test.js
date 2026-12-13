import { beforeAll, describe, expect, it, vi } from 'vitest'

let rolePath

beforeAll(async () => {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  })
  ;({ rolePath } = await import('./authStore.js'))
})

describe('rolePath', () => {
  it.each([
    ['ADMIN', '/admin'],
    ['SYSTEM_HEAD', '/system-head'],
    ['WORKER', '/worker'],
    ['STUDENT', '/student'],
  ])('routes %s users to %s', (role, expectedPath) => {
    expect(rolePath(role)).toBe(expectedPath)
  })
})
