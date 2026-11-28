import { useEffect, useRef, useState } from 'react'
import { loadWorkspace, storageKey, type Workspace } from './data'

export type Identity = { id: string; email: string }
type Remote = { revision: number; data: Workspace }
type Pending = { revision: number; mutation_id: string; data: Workspace }
type CacheEntry = { id: string; remote: Remote; pending?: Pending }
type SyncStatus = 'local' | 'saved' | 'saving' | 'offline' | 'conflict' | 'error'

export async function api<T>(path: string, body?: unknown, method = 'POST', accountId?: string): Promise<T> {
  const headers = new Headers()
  if (accountId) headers.set('X-Horizon-Account', accountId)
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  const response = await fetch(`/api/v1${path}`, {
    method: body === undefined ? 'GET' : method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  })
  let data: unknown
  try { data = await response.json() } catch { throw new ApiError(response.status, 'Workspace server unavailable') }
  if (!response.ok) {
    const detail = (data as { detail?: unknown }).detail
    throw new ApiError(response.status, typeof detail === 'string' ? detail : 'Check the values you entered.')
  }
  return data as T
}

class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

const sessionKey = 'horizon-os.current-account'

async function cache(id: string, value?: CacheEntry | null): Promise<CacheEntry | undefined> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('horizon-os', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('workspaces', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('workspaces', value === undefined ? 'readonly' : 'readwrite')
      const store = transaction.objectStore('workspaces')
      const request = value === undefined ? store.get(id) : value === null ? store.delete(id) : store.put(value)
      transaction.oncomplete = () => resolve(value === undefined ? request.result : undefined)
      transaction.onabort = transaction.onerror = () => reject(transaction.error)
    })
  } finally { database.close() }
}

function rememberedAccount(): Identity | undefined {
  try { return JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null') ?? undefined } catch { return undefined }
}

function remember(account?: Identity) {
  try {
    if (account) sessionStorage.setItem(sessionKey, JSON.stringify(account))
    else sessionStorage.removeItem(sessionKey)
  } catch { /* The authenticated cookie still works online. */ }
}

export function useWorkspaceData() {
  const [workspace, setWorkspace] = useState(loadWorkspace)
  const [account, setAccount] = useState<Identity>()
  const [status, setStatus] = useState<SyncStatus>('local')
  const [storageFailed, setStorageFailed] = useState(false)
  const owner = useRef<Identity>(undefined)
  const remote = useRef<Remote>(undefined)
  const pending = useRef<Pending>(undefined)
  const seen = useRef<Workspace>(undefined)
  const running = useRef(false)
  const generation = useRef(0)

  function attach(identity: Identity, server: Remote, waiting?: Pending) {
    generation.current++
    owner.current = identity
    remote.current = server
    pending.current = waiting
    seen.current = waiting?.data ?? server.data
    remember(identity)
    setAccount(identity)
    setWorkspace(seen.current)
    setStatus(waiting ? 'offline' : 'saved')
  }

  async function flush() {
    const id = owner.current?.id
    const expectedGeneration = generation.current
    if (!id || !remote.current || running.current || !pending.current) return
    running.current = true
    try {
      while (pending.current && remote.current && generation.current === expectedGeneration) {
        const change: Pending = pending.current
        try { await cache(id, { id, remote: remote.current, pending: change }) }
        catch { setStorageFailed(true) }
        if (!navigator.onLine) { setStatus('offline'); break }
        setStatus('saving')
        let response: Remote
        try { response = await api<Remote>('/workspace', change, 'PUT', id) }
        catch (error) {
          setStatus(error instanceof ApiError && error.status === 409 ? 'conflict' : navigator.onLine ? 'error' : 'offline')
          break
        }
        if (generation.current !== expectedGeneration) return
        remote.current = response
        const newest: Pending | undefined = pending.current
        pending.current = newest && newest.mutation_id !== change.mutation_id ? { ...newest, revision: response.revision } : undefined
        try { await cache(id, { id, remote: response, pending: pending.current }) }
        catch { setStorageFailed(true) }
        setStatus(pending.current ? 'saving' : 'saved')
      }
    } finally {
      running.current = false
      if (generation.current !== expectedGeneration && pending.current) void flush()
    }
  }

  useEffect(() => {
    let disposed = false
    async function restore() {
      const cachedIdentity = rememberedAccount()
      const start = generation.current
      const canRestore = () => !disposed && start === generation.current
      try {
        const identity = await api<Identity>('/auth/me')
        const server = await api<Remote>('/workspace', undefined, 'GET', identity.id)
        const stored = await cache(identity.id).catch(() => undefined)
        if (canRestore()) attach(identity, server, stored?.pending)
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          if (canRestore()) remember()
          return
        }
        if (cachedIdentity) {
          const stored = await cache(cachedIdentity.id).catch(() => undefined)
          if (stored && canRestore()) attach(cachedIdentity, stored.remote, stored.pending)
        }
      }
    }
    if (rememberedAccount()) void restore()
    function online() { void flush() }
    addEventListener('online', online)
    return () => { disposed = true; removeEventListener('online', online) }
  }, [])

  useEffect(() => {
    if (!account) {
      try { localStorage.setItem(storageKey, JSON.stringify(workspace)); setStorageFailed(false) }
      catch { setStorageFailed(true) }
      return
    }
    if (workspace !== seen.current && remote.current) {
      seen.current = workspace
      pending.current = { revision: remote.current.revision, mutation_id: crypto.randomUUID(), data: workspace }
    }
    if (pending.current) void flush()
    else if (remote.current) void cache(account.id, { id: account.id, remote: remote.current }).catch(() => setStorageFailed(true))
  }, [workspace, account])

  async function signIn(email: string, password: string, register: boolean, importLocal: boolean) {
    const identity = await api<Identity>(register ? '/auth/register' : '/auth/login', { email, password })
    const server = await api<Remote>('/workspace', undefined, 'GET', identity.id)
    const stored = await cache(identity.id).catch(() => undefined)
    const waiting = register && importLocal ? { revision: server.revision, mutation_id: crypto.randomUUID(), data: workspace } : stored?.pending
    attach(identity, server, waiting)
  }

  async function signOut() {
    if (pending.current || running.current) throw new Error('Sync your pending changes before signing out.')
    try { await api('/auth/logout', {}, 'POST', owner.current?.id) }
    catch (error) { if (!(error instanceof ApiError && error.status === 401)) throw error }
    const id = owner.current?.id
    generation.current++
    owner.current = undefined
    remote.current = undefined
    pending.current = undefined
    seen.current = undefined
    remember()
    setAccount(undefined)
    setWorkspace(loadWorkspace())
    setStatus('local')
    if (id) await cache(id, null).catch(() => undefined)
  }

  async function pullRemote() {
    if (!owner.current) return
    const identity = owner.current
    const server = await api<Remote>('/workspace', undefined, 'GET', identity.id)
    await cache(identity.id, { id: identity.id, remote: server })
    attach(identity, server)
  }

  return { workspace, setWorkspace, account, status, storageFailed, signIn, signOut, pullRemote, retry: flush }
}
