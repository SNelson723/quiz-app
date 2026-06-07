import api from "./client"
import type { User } from "../types"

interface TokenOut {
  access_token: string
  token_type: string
  user: User
}

export const register = (username: string, email: string, password: string) =>
  api.post<TokenOut>("/auth/register", { username, email, password })

export const login = (identifier: string, password: string) =>
  api.post<TokenOut>("/auth/login", { identifier, password })

export const getMe = () => api.get<User>("/auth/me")
