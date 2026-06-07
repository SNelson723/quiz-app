from datetime import datetime
from pydantic import BaseModel
from app.schemas.quiz import QuizSummary


# ── Submission ─────────────────────────────────────────────────────────────

class AnswerIn(BaseModel):
    question_id: int
    choice_id: int | None = None  # None = skipped


class AttemptSubmit(BaseModel):
    answers: list[AnswerIn]


# ── Results ────────────────────────────────────────────────────────────────

class AnswerResult(BaseModel):
    question_id: int
    question_text: str
    selected_choice_id: int | None
    selected_choice_text: str | None
    correct_choice_id: int
    correct_choice_text: str
    is_correct: bool


class AttemptResult(BaseModel):
    id: int
    quiz_id: int
    quiz_title: str
    user_id: int
    score: float
    total_questions: int
    correct_count: int
    started_at: datetime
    completed_at: datetime
    answers: list[AnswerResult]


# ── History (lightweight, for profile page) ────────────────────────────────

class AttemptSummary(BaseModel):
    id: int
    quiz_id: int
    quiz_title: str
    score: float | None
    total_questions: int
    started_at: datetime
    completed_at: datetime | None


# ── Profile ────────────────────────────────────────────────────────────────

class QuizBest(BaseModel):
    quiz_id: int
    quiz_title: str
    attempts: int
    best_score: float
    latest_score: float
    last_attempted_at: datetime


class UserProfile(BaseModel):
    id: int
    username: str
    role: str
    created_at: datetime
    total_attempts: int
    completed_attempts: int
    average_score: float | None
    quizzes_created: int
    best_per_quiz: list[QuizBest]
    recent_attempts: list[AttemptSummary]
