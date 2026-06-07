import api from "./client"
import type { AttemptResult, UserProfile } from "../types"

export const startAttempt = (quizId: number) =>
  api.post<{ attempt_id: number; quiz_id: number }>(`/attempts?quiz_id=${quizId}`)

export const submitAttempt = (attemptId: number, answers: { question_id: number; choice_id: number | null }[]) =>
  api.put<AttemptResult>(`/attempts/${attemptId}/submit`, { answers })

export const getAttempt = (attemptId: number) =>
  api.get<AttemptResult>(`/attempts/${attemptId}`)

export const getProfile = (userId: number) =>
  api.get<UserProfile>(`/users/${userId}/profile`)
