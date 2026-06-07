from datetime import datetime
from pydantic import BaseModel


# ── Choices ────────────────────────────────────────────────────────────────

class ChoiceIn(BaseModel):
    text: str
    is_correct: bool = False


class ChoiceOut(BaseModel):
    id: int
    text: str
    is_correct: bool

    model_config = {"from_attributes": True}


class ChoicePublic(BaseModel):
    """Choice without the correct-answer flag — sent during an active quiz."""
    id: int
    text: str

    model_config = {"from_attributes": True}


# ── Questions ──────────────────────────────────────────────────────────────

class QuestionIn(BaseModel):
    text: str
    order: int = 0
    choices: list[ChoiceIn]


class QuestionOut(BaseModel):
    id: int
    text: str
    order: int
    choices: list[ChoiceOut]

    model_config = {"from_attributes": True}


class QuestionPublic(BaseModel):
    """Question with choices but no correct-answer flags."""
    id: int
    text: str
    order: int
    choices: list[ChoicePublic]

    model_config = {"from_attributes": True}


# ── Quizzes ────────────────────────────────────────────────────────────────

class QuizCreate(BaseModel):
    title: str
    description: str | None = None
    category: str | None = None
    difficulty: str | None = None  # "beginner" | "intermediate" | "advanced"
    questions: list[QuestionIn]


class QuizUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    category: str | None = None
    difficulty: str | None = None


class QuizSummary(BaseModel):
    """Lightweight quiz card for list views."""
    id: int
    title: str
    description: str | None
    category: str | None
    difficulty: str | None
    creator_id: int
    creator_username: str
    question_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class QuizDetail(BaseModel):
    """Full quiz with questions — correct answers hidden for quiz-takers."""
    id: int
    title: str
    description: str | None
    category: str | None
    difficulty: str | None
    creator_id: int
    creator_username: str
    created_at: datetime
    questions: list[QuestionPublic]

    model_config = {"from_attributes": True}


class QuizDetailAdmin(BaseModel):
    """Full quiz with correct answers visible — for creator/admin views."""
    id: int
    title: str
    description: str | None
    category: str | None
    difficulty: str | None
    creator_id: int
    creator_username: str
    created_at: datetime
    questions: list[QuestionOut]

    model_config = {"from_attributes": True}


class QuizListOut(BaseModel):
    items: list[QuizSummary]
    total: int
    page: int
    page_size: int
