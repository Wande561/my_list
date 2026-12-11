import type { AuthResponse, FieldErrors, User } from '../features/auth/types'

const USER_KEY = 'mylist.user'

export class ApiError extends Error {
  status: number
  fieldErrors?: FieldErrors

  constructor(status: number, message: string, fieldErrors?: FieldErrors) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

// The access token lives in memory only; the refresh token is an httpOnly cookie.
let accessToken: string | null = null
let refreshPromise: Promise<User | null> | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function clearSession() {
  accessToken = null
  localStorage.removeItem(USER_KEY)
}

export function readStoredUser<T>(): T | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function storeUser(user: unknown) {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

async function performRefresh(): Promise<User | null> {
  try {
    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return null
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('json')) return null

    const data = (await response.json()) as AuthResponse
    accessToken = data.token
    storeUser(data.user)
    return data.user
  } catch {
    return null
  }
}

/** Exchanges the refresh cookie for a fresh access token (deduped). */
export function refreshSession(): Promise<User | null> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

function isCredentialEndpoint(path: string) {
  return (
    path.startsWith('/auth/login') ||
    path.startsWith('/auth/register') ||
    path.startsWith('/auth/refresh') ||
    path.startsWith('/auth/logout')
  )
}

function nonJsonMessage(status: number): string {
  if (status === 502 || status === 503 || status === 504) {
    return 'The API is not responding. Is the backend running on port 8080?'
  }
  if (status === 404) {
    return 'The API route was not found. Is the backend running and is the /api proxy configured?'
  }
  return `Unexpected response from the server (${status}). The API may be unreachable.`
}

type RequestOptions = Omit<RequestInit, 'body'> & { json?: unknown }

function send(path: string, options: RequestOptions): Promise<Response> {
  const { json, headers, ...rest } = options

  return fetch(`/api${path}`, {
    ...rest,
    credentials: 'include',
    headers: {
      ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  })
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type') ?? ''
  const text = await response.text()

  let data: unknown = null
  if (text) {
    if (!contentType.includes('json')) {
      throw new ApiError(response.ok ? 500 : response.status, nonJsonMessage(response.status))
    }
    try {
      data = JSON.parse(text)
    } catch {
      throw new ApiError(response.status, nonJsonMessage(response.status))
    }
  }

  if (!response.ok) {
    const body = data as { message?: string; fieldErrors?: FieldErrors } | null
    throw new ApiError(
      response.status,
      body?.message ?? `Request failed with status ${response.status}`,
      body?.fieldErrors,
    )
  }

  return data as T
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(path, options)

  if (response.status === 401 && !isCredentialEndpoint(path)) {
    const user = await refreshSession()
    if (user) {
      response = await send(path, options)
    } else {
      clearSession()
      window.dispatchEvent(new Event('mylist:unauthorized'))
    }
  }

  return parse<T>(response)
}

/** Turns an ApiError into a message suitable for a toast or inline alert. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Something went wrong'
}
