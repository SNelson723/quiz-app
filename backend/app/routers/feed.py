from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, selectinload
from app.db.base import get_db
from app.db.models import Attempt, User, Quiz
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/feed", tags=["feed"])


class FeedItem(BaseModel):
    attempt_id: int
    username: str
    quiz_id: int
    quiz_title: str
    score: float
    completed_at: datetime


@router.get("", response_model=list[FeedItem])
def get_feed(limit: int = 20, db: Session = Depends(get_db)):
    """Recent completed attempts across all users — public."""
    rows = (
        db.query(Attempt)
        .options(selectinload(Attempt.user), selectinload(Attempt.quiz))
        .filter(Attempt.completed_at.isnot(None))
        .order_by(Attempt.completed_at.desc())
        .limit(limit)
        .all()
    )
    return [
        FeedItem(
            attempt_id=a.id,
            username=a.user.username,
            quiz_id=a.quiz_id,
            quiz_title=a.quiz.title,
            score=a.score,
            completed_at=a.completed_at,
        )
        for a in rows
    ]
