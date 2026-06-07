export interface User {
  id: number
  username: string
  email: string
  role: "user" | "admin"
  created_at: string
}

export interface Choice {
  id: number
  text: string
  is_correct?: boolean // only present in admin/creator view
}

export interface Question {
  id: number
  text: string
  order: number
  choices: Choice[]
}

export interface QuizSummary {
  id: number
  title: string
  description: string | null
  category: string | null
  difficulty: string | null
  creator_id: number
  creator_username: string
  question_count: number
  created_at: string
}

export interface QuizDetail {
  id: number
  title: string
  description: string | null
  category: string | null
  difficulty: string | null
  creator_id: number
  creator_username: string
  created_at: string
  questions: Question[]
}

export interface QuizListOut {
  items: QuizSummary[]
  total: number
  page: number
  page_size: number
}

export interface AnswerResult {
  question_id: number
  question_text: string
  selected_choice_id: number | null
  selected_choice_text: string | null
  correct_choice_id: number
  correct_choice_text: string
  is_correct: boolean
}

export interface AttemptResult {
  id: number
  quiz_id: number
  quiz_title: string
  user_id: number
  score: number
  total_questions: number
  correct_count: number
  started_at: string
  completed_at: string
  answers: AnswerResult[]
}

export interface AttemptSummary {
  id: number
  quiz_id: number
  quiz_title: string
  score: number | null
  total_questions: number
  started_at: string
  completed_at: string | null
}

export interface QuizBest {
  quiz_id: number
  quiz_title: string
  attempts: number
  best_score: number
  latest_score: number
  last_attempted_at: string
}

export interface FeedItem {
  attempt_id: number
  username: string
  quiz_id: number
  quiz_title: string
  score: number
  completed_at: string
}

export interface UserProfile {
  id: number
  username: string
  role: string
  created_at: string
  total_attempts: number
  completed_attempts: number
  average_score: number | null
  quizzes_created: number
  best_per_quiz: QuizBest[]
  recent_attempts: AttemptSummary[]
}
