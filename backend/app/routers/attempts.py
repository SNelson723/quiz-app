from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, selectinload
from app.db.base import get_db
from app.db.models import Attempt, AttemptAnswer, Choice, Question, Quiz, User
from app.schemas.attempt import AttemptResult, AttemptSubmit, AnswerResult
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/attempts", tags=["attempts"])


def _load_attempt(db: Session, attempt_id: int) -> Attempt:
    attempt = (
        db.query(Attempt)
        .options(
            selectinload(Attempt.answers).selectinload(AttemptAnswer.question)
            .selectinload(Question.choices),
            selectinload(Attempt.answers).selectinload(AttemptAnswer.selected_choice),
            selectinload(Attempt.quiz),
        )
        .filter(Attempt.id == attempt_id)
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    return attempt


def _build_result(attempt: Attempt) -> AttemptResult:
    answer_results: list[AnswerResult] = []
    correct_count = 0

    for aa in attempt.answers:
        correct_choice = next((c for c in aa.question.choices if c.is_correct), None)
        if correct_choice is None:
            continue  # malformed question — skip gracefully

        answer_results.append(AnswerResult(
            question_id=aa.question_id,
            question_text=aa.question.text,
            selected_choice_id=aa.choice_id,
            selected_choice_text=aa.selected_choice.text if aa.selected_choice else None,
            correct_choice_id=correct_choice.id,
            correct_choice_text=correct_choice.text,
            is_correct=aa.is_correct,
        ))
        if aa.is_correct:
            correct_count += 1

    total = len(answer_results)
    score = (correct_count / total * 100) if total > 0 else 0.0

    return AttemptResult(
        id=attempt.id,
        quiz_id=attempt.quiz_id,
        quiz_title=attempt.quiz.title,
        user_id=attempt.user_id,
        score=round(score, 1),
        total_questions=total,
        correct_count=correct_count,
        started_at=attempt.started_at,
        completed_at=attempt.completed_at,
        answers=answer_results,
    )


# ── Start attempt ──────────────────────────────────────────────────────────

@router.post("", status_code=status.HTTP_201_CREATED)
def start_attempt(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Creates a new in-progress attempt. Returns the attempt id."""
    quiz = db.get(Quiz, quiz_id)
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    attempt = Attempt(user_id=current_user.id, quiz_id=quiz_id)
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return {"attempt_id": attempt.id, "quiz_id": quiz_id}


# ── Submit attempt ─────────────────────────────────────────────────────────

@router.put("/{attempt_id}/submit", response_model=AttemptResult)
def submit_attempt(
    attempt_id: int,
    payload: AttemptSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    attempt = db.get(Attempt, attempt_id)
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    if attempt.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your attempt")
    if attempt.completed_at is not None:
        raise HTTPException(status_code=400, detail="Attempt already submitted")

    # Load quiz questions with choices for validation
    quiz = (
        db.query(Quiz)
        .options(selectinload(Quiz.questions).selectinload(Question.choices))
        .filter(Quiz.id == attempt.quiz_id)
        .first()
    )
    question_map = {q.id: q for q in quiz.questions}

    # Validate all submitted question_ids belong to this quiz
    for ans in payload.answers:
        if ans.question_id not in question_map:
            raise HTTPException(
                status_code=400,
                detail=f"Question {ans.question_id} does not belong to this quiz",
            )

    # Validate submitted choice_ids belong to the correct question
    for ans in payload.answers:
        if ans.choice_id is not None:
            question = question_map[ans.question_id]
            valid_choice_ids = {c.id for c in question.choices}
            if ans.choice_id not in valid_choice_ids:
                raise HTTPException(
                    status_code=400,
                    detail=f"Choice {ans.choice_id} does not belong to question {ans.question_id}",
                )

    # Build a set of answered question ids to detect missing questions
    answered_ids = {a.question_id for a in payload.answers}

    # Persist answers — fill in skipped questions automatically
    for question in quiz.questions:
        if question.id in answered_ids:
            submitted = next(a for a in payload.answers if a.question_id == question.id)
            choice_id = submitted.choice_id
        else:
            choice_id = None  # treat unanswered as skipped

        correct_choice = next((c for c in question.choices if c.is_correct), None)
        is_correct = (
            choice_id is not None
            and correct_choice is not None
            and choice_id == correct_choice.id
        )
        db.add(AttemptAnswer(
            attempt_id=attempt_id,
            question_id=question.id,
            choice_id=choice_id,
            is_correct=is_correct,
        ))

    # Score and close
    total = len(quiz.questions)
    correct = sum(
        1 for q in quiz.questions
        for a in payload.answers
        if a.question_id == q.id and a.choice_id is not None
        and any(c.id == a.choice_id and c.is_correct for c in q.choices)
    )
    attempt.score = round(correct / total * 100, 1) if total > 0 else 0.0
    attempt.completed_at = datetime.now(timezone.utc)

    db.commit()
    return _build_result(_load_attempt(db, attempt_id))


# ── Get one attempt result ─────────────────────────────────────────────────

@router.get("/{attempt_id}", response_model=AttemptResult)
def get_attempt(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    attempt = _load_attempt(db, attempt_id)
    if attempt.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    if attempt.completed_at is None:
        raise HTTPException(status_code=400, detail="Attempt not yet submitted")
    return _build_result(attempt)
