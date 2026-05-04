import '@testing-library/jest-dom'

// Mock IndexedDB for tests
import 'fake-indexeddb/auto'

// Mock Service Worker
Object.defineProperty(navigator, 'serviceWorker', {
  value: {
    register: vi.fn().mockResolvedValue({}),
    ready: Promise.resolve({ pushManager: { subscribe: vi.fn() } }),
  },
  writable: true,
})

// Mock Web Crypto for tests (Node has it but needs subtle)
if (!globalThis.crypto?.subtle) {
  const { webcrypto } = await import('node:crypto')
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto })
}
