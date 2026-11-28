export type User = {
  id: string
  email: string
  displayName: string
  createdAt: string
}

export type AuthResponse = {
  token: string
  user: User
}

export type FieldErrors = Record<string, string>
