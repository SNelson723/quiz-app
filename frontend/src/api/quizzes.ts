import api from "./client"
import type { QuizDetail, QuizListOut } from "../types"

export const listQuizzes = (page = 1, pageSize = 12, category?: string, difficulty?: string) =>
  api.get<QuizListOut>("/quizzes", { params: { page, page_size: pageSize, category, difficulty } })

export const getQuiz = (id: number) => api.get<QuizDetail>(`/quizzes/${id}`)

export const getQuizAdmin = (id: number) => api.get<QuizDetail>(`/quizzes/${id}/admin`)

export const createQuiz = (data: unknown) => api.post<QuizDetail>("/quizzes", data)

export const updateQuiz = (id: number, data: unknown) => api.patch<QuizDetail>(`/quizzes/${id}`, data)

export const deleteQuiz = (id: number) => api.delete(`/quizzes/${id}`)
