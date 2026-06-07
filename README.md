# Quiz App

A full-stack quiz application. Create accounts, take quizzes, create your own, and track your performance over time.

**Stack:** React + Vite + TypeScript (frontend) · Python FastAPI + SQLite (backend)

---

## Quick Start (Local Development)

### 1. Backend

```bash
cd backend
python -m venv venv

# Windows
.\venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
python -m seed.seed       # creates quiz_app.db and loads seed data
uvicorn main:app --port 8001 --reload
```

API is now running at **http://localhost:8001**  
Interactive docs at **http://localhost:8001/docs**

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App is now running at **http://localhost:5173** (or next available port)

---

## Dev Login Credentials

| Role  | Username  | Password  |
|-------|-----------|-----------|
| Admin | `admin`   | `admin123`|
| User  | `stephen` | `pass1234`|
| User  | `alice`   | `pass1234`|

Seed data includes three quizzes: **AWS Fundamentals** (20 questions), **Python Basics**, and **HTTP & REST APIs**.

---

## Project Structure

```
quiz-app/
├── backend/
│   ├── app/
│   │   ├── core/        config, JWT/bcrypt helpers, auth dependencies
│   │   ├── db/          SQLAlchemy models and session
│   │   ├── routers/     auth, quizzes, attempts, users, feed
│   │   └── schemas/     Pydantic request/response models
│   ├── seed/            seed.py — idempotent dev data loader
│   └── main.py          FastAPI app entry point
├── frontend/
│   └── src/
│       ├── api/         Axios calls (auth, quizzes, attempts, feed)
│       ├── components/  Navbar, QuizCard, ProtectedRoute, Spinner
│       ├── context/     AuthContext — JWT stored in localStorage
│       ├── pages/       Login, Dashboard, QuizPage, CreateQuiz, Profile
│       └── types/       Shared TypeScript interfaces
└── deploy/              Nginx config, systemd service, S3 policy, deploy guide
```

---

## Key Decisions

- **Port 8001** — port 8000 is in use by another local app
- **SQLite** — zero-config for local dev; swap to Postgres by changing `DATABASE_URL` in `.env`
- **Auth** — JWT access tokens (24h), bcrypt password hashing, no refresh tokens
- **Admin role** — admins can delete any quiz or user; regular users manage only their own content
- **Correct answers hidden** — `GET /quizzes/{id}` strips `is_correct` from choices; only revealed after submitting an attempt

---

## Environment Variables

### Backend (`backend/.env`)

```
SECRET_KEY=your-secret-key-here
CORS_ORIGIN=https://your-cloudfront-domain.cloudfront.net
DATABASE_URL=sqlite:///./quiz_app.db
```

`SECRET_KEY` and `CORS_ORIGIN` are the only values that must change for production. The backend works without a `.env` file in local dev (safe defaults apply).

### Frontend (`frontend/.env.production`)

```
VITE_API_URL=http://your-ec2-public-ip
```

---

## Deploying to AWS

See **[deploy/README.md](deploy/README.md)** for the full step-by-step guide covering:

- EC2 setup (Python, Nginx, systemd service)
- S3 static website hosting
- CloudFront distribution (HTTPS + SPA routing fix)
- Redeployment cheatsheets

---

## Resetting Local Data

```bash
# From backend/
Remove-Item quiz_app.db        # Windows PowerShell
rm quiz_app.db                 # Mac/Linux

python -m seed.seed            # recreate with fresh seed data
```
