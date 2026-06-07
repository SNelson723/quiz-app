"""
Run from the backend/ folder:
    python -m seed.seed

Idempotent — safe to re-run. Skips creation if data already exists.
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.db.base import Base, engine, SessionLocal
from app.db.models import User, Quiz, Question, Choice, Attempt, AttemptAnswer
from app.core.security import hash_password
from datetime import datetime, timezone

Base.metadata.create_all(bind=engine)

# ── Seed definitions ───────────────────────────────────────────────────────

USERS = [
    {"username": "admin",   "email": "admin@quizapp.com",  "password": "admin123",  "role": "admin"},
    {"username": "stephen", "email": "stephen@quizapp.com","password": "pass1234",  "role": "user"},
    {"username": "alice",   "email": "alice@quizapp.com",  "password": "pass1234",  "role": "user"},
]

QUIZZES = [
    {
        "title": "AWS Fundamentals",
        "description": (
            "Core concepts for deploying full-stack apps on AWS Free Tier. "
            "Covers IAM, S3, EC2, FastAPI deployment, and CloudFront."
        ),
        "category": "Cloud / DevOps",
        "difficulty": "beginner",
        "creator": "stephen",
        "questions": [
            {
                "text": "What is AWS best practice for daily console work?",
                "choices": [
                    ("Always use the root account", False),
                    ("Create an IAM user with only needed permissions", True),
                    ("Share the root password with your team", False),
                    ("Use a guest account", False),
                ],
            },
            {
                "text": "What does IAM stand for?",
                "choices": [
                    ("Internet Access Management", False),
                    ("Identity and Access Management", True),
                    ("Instance and Authorization Model", False),
                    ("Integrated Admin Module", False),
                ],
            },
            {
                "text": "Which EC2 instance type is eligible for the AWS Free Tier?",
                "choices": [
                    ("t3.large", False),
                    ("m5.micro", False),
                    ("t2.micro", True),
                    ("c4.small", False),
                ],
            },
            {
                "text": "How many free EC2 hours does the Free Tier provide per month?",
                "choices": [
                    ("500 hours", False),
                    ("600 hours", False),
                    ("750 hours", True),
                    ("1000 hours", False),
                ],
            },
            {
                "text": "What is an S3 'bucket'?",
                "choices": [
                    ("A virtual machine", False),
                    ("A container for storing files (objects)", True),
                    ("A type of database", False),
                    ("A networking subnet", False),
                ],
            },
            {
                "text": "What is the 'key' of an S3 object?",
                "choices": [
                    ("A security credential", False),
                    ("The file size", False),
                    ("The path/name of the file (e.g. images/logo.png)", True),
                    ("The bucket's region", False),
                ],
            },
            {
                "text": "How should an EC2 app access S3 without hardcoding credentials?",
                "choices": [
                    ("Store credentials in a .env file", False),
                    ("Use an IAM Role attached to the EC2 instance", True),
                    ("Email the credentials to yourself", False),
                    ("Use a public bucket", False),
                ],
            },
            {
                "text": "What is the S3 Free Tier storage limit?",
                "choices": [
                    ("1 GB", False),
                    ("5 GB", True),
                    ("10 GB", False),
                    ("50 GB", False),
                ],
            },
            {
                "text": "Why is a React/Vite build deployed to S3 instead of EC2?",
                "choices": [
                    ("EC2 is too slow", False),
                    ("Vite builds to static files — no server needed", True),
                    ("S3 has better uptime", False),
                    ("EC2 doesn't support Node.js", False),
                ],
            },
            {
                "text": "What command builds a Vite React app for production?",
                "choices": [
                    ("npm start", False),
                    ("vite deploy", False),
                    ("npm run build", True),
                    ("npm run export", False),
                ],
            },
            {
                "text": "Why should the S3 static site error document be set to index.html?",
                "choices": [
                    ("To show a custom 404 page", False),
                    ("So React Router can handle all routes including direct deep links", True),
                    ("To improve performance", False),
                    ("AWS requires it", False),
                ],
            },
            {
                "text": "What is AWS CloudFront?",
                "choices": [
                    ("A file storage service", False),
                    ("A database service", False),
                    ("A CDN that adds HTTPS and global caching in front of S3", True),
                    ("An EC2 load balancer", False),
                ],
            },
            {
                "text": "Which prefix must Vite environment variables use to be accessible in browser code?",
                "choices": [
                    ("REACT_APP_", False),
                    ("ENV_", False),
                    ("PUBLIC_", False),
                    ("VITE_", True),
                ],
            },
            {
                "text": "Which Ubuntu AMI is recommended for EC2 in beginner AWS setups?",
                "choices": [
                    ("Ubuntu 20.04 LTS", False),
                    ("Ubuntu 22.04 LTS", False),
                    ("Ubuntu 24.04 LTS", True),
                    ("Amazon Linux 2", False),
                ],
            },
            {
                "text": "What port does FastAPI/Uvicorn use by convention?",
                "choices": [
                    ("3000", False),
                    ("5000", False),
                    ("8000", True),
                    ("8080", False),
                ],
            },
            {
                "text": "Which tool keeps FastAPI running after you close your SSH session?",
                "choices": [
                    ("nohup", False),
                    ("screen", False),
                    ("pm2", False),
                    ("systemd", True),
                ],
            },
            {
                "text": "Why must FastAPI be configured with CORS middleware?",
                "choices": [
                    ("To improve speed", False),
                    ("Browsers block cross-origin requests unless the API explicitly allows them", True),
                    ("S3 requires it", False),
                    ("FastAPI won't start without it", False),
                ],
            },
            {
                "text": "What is the correct way to upload a Vite build to S3?",
                "choices": [
                    ("Upload the entire dist/ folder", False),
                    ("Upload the contents inside dist/, not the folder itself", True),
                    ("Run npm deploy", False),
                    ("Use the AWS CLI only", False),
                ],
            },
            {
                "text": "On Windows, what replaces chmod 400 when using SSH with a .pem file?",
                "choices": [
                    ("icacls", False),
                    ("Nothing — skip it; PowerShell SSH works without it", True),
                    ("attrib -r", False),
                    ("Set-ItemProperty", False),
                ],
            },
            {
                "text": "What is the safest billing safeguard to set up immediately after creating an AWS account?",
                "choices": [
                    ("Enable multi-factor authentication", False),
                    ("Set a Zero Spend Budget alert in AWS Budgets", True),
                    ("Call AWS support", False),
                    ("Disable your credit card", False),
                ],
            },
        ],
    },
    {
        "title": "Python Basics",
        "description": "Core Python concepts every developer should know.",
        "category": "Programming",
        "difficulty": "beginner",
        "creator": "alice",
        "questions": [
            {
                "text": "Which keyword defines a function in Python?",
                "choices": [
                    ("function", False),
                    ("def", True),
                    ("fn", False),
                    ("func", False),
                ],
            },
            {
                "text": "What data type is the result of 7 / 2 in Python 3?",
                "choices": [
                    ("int", False),
                    ("float", True),
                    ("double", False),
                    ("fraction", False),
                ],
            },
            {
                "text": "Which of these creates an empty dictionary?",
                "choices": [
                    ("[]", False),
                    ("()", False),
                    ("{}", True),
                    ("set()", False),
                ],
            },
            {
                "text": "What does len([1, 2, 3]) return?",
                "choices": [
                    ("2", False),
                    ("3", True),
                    ("4", False),
                    ("None", False),
                ],
            },
            {
                "text": "Which statement correctly imports the math module?",
                "choices": [
                    ("include math", False),
                    ("require math", False),
                    ("import math", True),
                    ("using math", False),
                ],
            },
        ],
    },
    {
        "title": "HTTP & REST APIs",
        "description": "Fundamentals of HTTP and RESTful API design.",
        "category": "Web Development",
        "difficulty": "intermediate",
        "creator": "alice",
        "questions": [
            {
                "text": "Which HTTP method is used to create a new resource?",
                "choices": [
                    ("GET", False),
                    ("POST", True),
                    ("DELETE", False),
                    ("HEAD", False),
                ],
            },
            {
                "text": "What HTTP status code means 'Not Found'?",
                "choices": [
                    ("200", False),
                    ("301", False),
                    ("403", False),
                    ("404", True),
                ],
            },
            {
                "text": "What does REST stand for?",
                "choices": [
                    ("Remote Execution State Transfer", False),
                    ("Representational State Transfer", True),
                    ("Reliable Endpoint Service Technology", False),
                    ("Routed Event Socket Transfer", False),
                ],
            },
            {
                "text": "Which HTTP method should be idempotent and not change server state?",
                "choices": [
                    ("POST", False),
                    ("PATCH", False),
                    ("GET", True),
                    ("PUT", False),
                ],
            },
            {
                "text": "What does a 401 status code mean?",
                "choices": [
                    ("Forbidden", False),
                    ("Unauthorized", True),
                    ("Bad Request", False),
                    ("Not Found", False),
                ],
            },
        ],
    },
]


# ── Helpers ────────────────────────────────────────────────────────────────

def seed():
    db = SessionLocal()
    try:
        # Users
        user_map: dict[str, User] = {}
        for u in USERS:
            existing = db.query(User).filter(User.username == u["username"]).first()
            if existing:
                print(f"  [skip] user '{u['username']}' already exists")
                user_map[u["username"]] = existing
            else:
                user = User(
                    username=u["username"],
                    email=u["email"],
                    hashed_password=hash_password(u["password"]),
                    role=u["role"],
                )
                db.add(user)
                db.flush()
                user_map[u["username"]] = user
                print(f"  [+] user '{u['username']}' (role={u['role']})")

        db.commit()

        # Quizzes
        for qz_data in QUIZZES:
            existing = db.query(Quiz).filter(Quiz.title == qz_data["title"]).first()
            if existing:
                print(f"  [skip] quiz '{qz_data['title']}' already exists")
                continue

            creator = user_map[qz_data["creator"]]
            quiz = Quiz(
                title=qz_data["title"],
                description=qz_data["description"],
                category=qz_data["category"],
                difficulty=qz_data["difficulty"],
                creator_id=creator.id,
            )
            db.add(quiz)
            db.flush()

            for i, q_data in enumerate(qz_data["questions"]):
                question = Question(quiz_id=quiz.id, text=q_data["text"], order=i + 1)
                db.add(question)
                db.flush()
                for text, is_correct in q_data["choices"]:
                    db.add(Choice(question_id=question.id, text=text, is_correct=is_correct))

            db.commit()
            print(f"  [+] quiz '{qz_data['title']}' ({len(qz_data['questions'])} questions)")

        print("\nSeed complete.")
        _print_login_info()

    finally:
        db.close()


def _print_login_info():
    print("\n" + "=" * 50)
    print("DEV LOGIN CREDENTIALS")
    print("=" * 50)
    for u in USERS:
        print(f"  {u['role']:6}  username: {u['username']:10}  password: {u['password']}")
    print("=" * 50)


if __name__ == "__main__":
    print("Seeding database...")
    seed()
