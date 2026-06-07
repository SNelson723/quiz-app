from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session, selectinload
from app.db.base import get_db
from app.db.models import Attempt, Quiz, User
from app.schemas.attempt import AttemptSummary, QuizBest, UserProfile
from app.core.dependencies import get_current_user, require_admin
from app.schemas.user import UserOut

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/", response_model=list[UserOut])
def list_users(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return db.query(User).order_by(User.created_at.desc()).all()


@router.delete("/{user_id}", status_code=204)
def delete_user(
    user_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    db.delete(user)
    db.commit()


@router.get("/{user_id}/profile", response_model=UserProfile)
def get_profile(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Users can only view their own profile; admins can view anyone's
    if user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")

    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # All attempts for this user, with quiz loaded
    attempts = (
        db.query(Attempt)
        .options(selectinload(Attempt.quiz))
        .filter(Attempt.user_id == user_id)
        .order_by(Attempt.started_at.desc())
        .all()
    )

    completed = [a for a in attempts if a.completed_at is not None]
    scores = [a.score for a in completed if a.score is not None]
    avg_score = round(sum(scores) / len(scores), 1) if scores else None

    quizzes_created = db.query(func.count(Quiz.id)).filter(Quiz.creator_id == user_id).scalar()

    # Best per quiz (across all completed attempts)
    by_quiz: dict[int, list[Attempt]] = {}
    for a in completed:
        by_quiz.setdefault(a.quiz_id, []).append(a)

    best_per_quiz: list[QuizBest] = []
    for quiz_id, quiz_attempts in by_quiz.items():
        quiz_attempts_sorted = sorted(quiz_attempts, key=lambda x: x.started_at, reverse=True)
        scores_for_quiz = [a.score for a in quiz_attempts if a.score is not None]
        best_per_quiz.append(QuizBest(
            quiz_id=quiz_id,
            quiz_title=quiz_attempts[0].quiz.title,
            attempts=len(quiz_attempts),
            best_score=max(scores_for_quiz) if scores_for_quiz else 0.0,
            latest_score=quiz_attempts_sorted[0].score or 0.0,
            last_attempted_at=quiz_attempts_sorted[0].started_at,
        ))
    best_per_quiz.sort(key=lambda x: x.last_attempted_at, reverse=True)

    recent = [
        AttemptSummary(
            id=a.id,
            quiz_id=a.quiz_id,
            quiz_title=a.quiz.title,
            score=a.score,
            total_questions=0,  # filled below
            started_at=a.started_at,
            completed_at=a.completed_at,
        )
        for a in attempts[:20]
    ]

    return UserProfile(
        id=user.id,
        username=user.username,
        role=user.role,
        created_at=user.created_at,
        total_attempts=len(attempts),
        completed_attempts=len(completed),
        average_score=avg_score,
        quizzes_created=quizzes_created,
        best_per_quiz=best_per_quiz,
        recent_attempts=recent,
    )
