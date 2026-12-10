import type { FieldErrors } from '../features/auth/types'

const TOKEN_KEY = 'mylist.token'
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

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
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

type RequestOptions = Omit<RequestInit, 'body'> & { json?: unknown }

/** Friendly text for responses that are not JSON (proxy errors, HTML error pages). */
function nonJsonMessage(status: number): string {
  if (status === 502 || status === 503 || status === 504) {
    return 'The API is not responding. Is the backend running on port 8080?'
  }
  if (status === 404) {
    return 'The API route was not found. Is the backend running and is the /api proxy configured?'
  }
  return `Unexpected response from the server (${status}). The API may be unreachable.`
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { json, headers, ...rest } = options
  const token = getToken()

  const response = await fetch(`/api${path}`, {
    ...rest,
    headers: {
      ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  })

  if (response.status === 401 && token) {
    clearSession()
    window.dispatchEvent(new Event('mylist:unauthorized'))
  }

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

/** Turns an ApiError into a message suitable for a toast or inline alert. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Something went wrong'
}
