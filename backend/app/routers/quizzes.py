from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, selectinload
from app.db.base import get_db
from app.db.models import Quiz, Question, Choice, User
from app.schemas.quiz import (
    QuizCreate, QuizUpdate, QuizSummary, QuizDetail, QuizDetailAdmin, QuizListOut,
)
from app.core.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/quizzes", tags=["quizzes"])


def _load_quiz(db: Session, quiz_id: int) -> Quiz:
    quiz = (
        db.query(Quiz)
        .options(
            selectinload(Quiz.questions).selectinload(Question.choices),
            selectinload(Quiz.creator),
        )
        .filter(Quiz.id == quiz_id)
        .first()
    )
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return quiz


def _quiz_to_summary(quiz: Quiz) -> QuizSummary:
    return QuizSummary(
        id=quiz.id,
        title=quiz.title,
        description=quiz.description,
        category=quiz.category,
        difficulty=quiz.difficulty,
        creator_id=quiz.creator_id,
        creator_username=quiz.creator.username,
        question_count=len(quiz.questions),
        created_at=quiz.created_at,
    )


def _quiz_to_detail(quiz: Quiz) -> QuizDetail:
    return QuizDetail(
        id=quiz.id,
        title=quiz.title,
        description=quiz.description,
        category=quiz.category,
        difficulty=quiz.difficulty,
        creator_id=quiz.creator_id,
        creator_username=quiz.creator.username,
        created_at=quiz.created_at,
        questions=quiz.questions,
    )


def _quiz_to_detail_admin(quiz: Quiz) -> QuizDetailAdmin:
    return QuizDetailAdmin(
        id=quiz.id,
        title=quiz.title,
        description=quiz.description,
        category=quiz.category,
        difficulty=quiz.difficulty,
        creator_id=quiz.creator_id,
        creator_username=quiz.creator.username,
        created_at=quiz.created_at,
        questions=quiz.questions,
    )


# ── List ───────────────────────────────────────────────────────────────────

@router.get("", response_model=QuizListOut)
def list_quizzes(
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    category: str | None = Query(None),
    difficulty: str | None = Query(None),
    db: Session = Depends(get_db),
):
    q = (
        db.query(Quiz)
        .options(selectinload(Quiz.questions), selectinload(Quiz.creator))
    )
    if category:
        q = q.filter(Quiz.category == category)
    if difficulty:
        q = q.filter(Quiz.difficulty == difficulty)

    total = q.count()
    quizzes = q.order_by(Quiz.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return QuizListOut(
        items=[_quiz_to_summary(qz) for qz in quizzes],
        total=total,
        page=page,
        page_size=page_size,
    )


# ── Create ─────────────────────────────────────────────────────────────────

@router.post("", response_model=QuizDetailAdmin, status_code=status.HTTP_201_CREATED)
def create_quiz(
    payload: QuizCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not payload.questions:
        raise HTTPException(status_code=400, detail="A quiz must have at least one question")

    quiz = Quiz(
        title=payload.title,
        description=payload.description,
        category=payload.category,
        difficulty=payload.difficulty,
        creator_id=current_user.id,
    )
    db.add(quiz)
    db.flush()  # get quiz.id without committing

    for q_data in payload.questions:
        question = Question(quiz_id=quiz.id, text=q_data.text, order=q_data.order)
        db.add(question)
        db.flush()

        correct_count = sum(1 for c in q_data.choices if c.is_correct)
        if correct_count != 1:
            raise HTTPException(
                status_code=400,
                detail=f"Question '{q_data.text[:40]}' must have exactly one correct choice",
            )

        for c_data in q_data.choices:
            db.add(Choice(question_id=question.id, text=c_data.text, is_correct=c_data.is_correct))

    db.commit()
    return _quiz_to_detail_admin(_load_quiz(db, quiz.id))


# ── Get one ────────────────────────────────────────────────────────────────

@router.get("/{quiz_id}", response_model=QuizDetail)
def get_quiz(quiz_id: int, db: Session = Depends(get_db)):
    return _quiz_to_detail(_load_quiz(db, quiz_id))


@router.get("/{quiz_id}/admin", response_model=QuizDetailAdmin)
def get_quiz_admin(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    quiz = _load_quiz(db, quiz_id)
    if current_user.role != "admin" and quiz.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    return _quiz_to_detail_admin(quiz)


# ── Update ─────────────────────────────────────────────────────────────────

@router.patch("/{quiz_id}", response_model=QuizDetailAdmin)
def update_quiz(
    quiz_id: int,
    payload: QuizUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    quiz = _load_quiz(db, quiz_id)
    if current_user.role != "admin" and quiz.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(quiz, field, value)

    db.commit()
    return _quiz_to_detail_admin(_load_quiz(db, quiz_id))


# ── Delete ─────────────────────────────────────────────────────────────────

@router.delete("/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_quiz(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    quiz = db.get(Quiz, quiz_id)
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    if current_user.role != "admin" and quiz.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    db.delete(quiz)
    db.commit()
