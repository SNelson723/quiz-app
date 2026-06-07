import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { getQuiz } from "../api/quizzes"
import { startAttempt, submitAttempt } from "../api/attempts"
import Spinner from "../components/Spinner"
import type { QuizDetail, AttemptResult } from "../types"

type Phase = "ready" | "taking" | "results"

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: "#a6e3a1",
  intermediate: "#fab387",
  advanced: "#f38ba8",
}

export default function QuizPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [quiz, setQuiz] = useState<QuizDetail | null>(null)
  const [phase, setPhase] = useState<Phase>("ready")
  const [attemptId, setAttemptId] = useState<number | null>(null)
  const [answers, setAnswers] = useState<Record<number, number>>({}) // question_id → choice_id
  const [result, setResult] = useState<AttemptResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!id) return
    getQuiz(Number(id))
      .then((r) => setQuiz(r.data))
      .catch(() => setError("Quiz not found."))
      .finally(() => setLoading(false))
  }, [id])

  const handleStart = async () => {
    if (!quiz) return
    setError("")
    try {
      const res = await startAttempt(quiz.id)
      setAttemptId(res.data.attempt_id)
      setAnswers({})
      setPhase("taking")
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch {
      setError("Could not start quiz. Please try again.")
    }
  }

  const handleSelect = (questionId: number, choiceId: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: choiceId }))
  }

  const handleSubmit = async () => {
    if (!attemptId || !quiz) return
    const unanswered = quiz.questions.filter((q) => answers[q.id] == null).length
    if (unanswered > 0) {
      if (!confirm(`You have ${unanswered} unanswered question${unanswered > 1 ? "s" : ""}. Submit anyway?`)) return
    }
    setSubmitting(true)
    setError("")
    try {
      const payload = quiz.questions.map((q) => ({
        question_id: q.id,
        choice_id: answers[q.id] ?? null,
      }))
      const res = await submitAttempt(attemptId, payload)
      setResult(res.data)
      setPhase("results")
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch {
      setError("Submission failed. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleRetake = () => {
    setPhase("ready")
    setResult(null)
    setAttemptId(null)
    setAnswers({})
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  if (loading) return <Spinner />
  if (!quiz) return <p style={styles.errorMsg}>{error || "Quiz not found."}</p>

  // ── Results screen ─────────────────────────────────────────────────────
  if (phase === "results" && result) {
    const pct = result.score
    const scoreColor = pct >= 80 ? "#a6e3a1" : pct >= 50 ? "#fab387" : "#f38ba8"

    return (
      <div style={styles.page}>
        <div style={styles.resultsCard}>
          <h2 style={styles.resultsTitle}>Results</h2>
          <p style={styles.resultsQuizName}>{quiz.title}</p>

          <div style={styles.scoreBig}>
            <span style={{ ...styles.scoreNum, color: scoreColor }}>{pct}%</span>
            <span style={styles.scoreFraction}>
              {result.correct_count} / {result.total_questions} correct
            </span>
          </div>

          {/* Score bar */}
          <div style={styles.barTrack}>
            <div style={{ ...styles.barFill, width: `${pct}%`, background: scoreColor }} />
          </div>

          {/* Per-question breakdown */}
          <div style={styles.breakdown}>
            {result.answers.map((a, i) => (
              <div key={a.question_id} style={{ ...styles.answerRow, borderLeftColor: a.is_correct ? "#a6e3a1" : "#f38ba8" }}>
                <div style={styles.answerHeader}>
                  <span style={styles.qNum}>Q{i + 1}</span>
                  <span style={{ color: a.is_correct ? "#a6e3a1" : "#f38ba8", fontSize: "0.85rem" }}>
                    {a.is_correct ? "✓ Correct" : "✗ Incorrect"}
                  </span>
                </div>
                <p style={styles.qText}>{a.question_text}</p>
                {!a.is_correct && a.selected_choice_text && (
                  <p style={styles.yourAnswer}>Your answer: {a.selected_choice_text}</p>
                )}
                {!a.is_correct && !a.selected_choice_text && (
                  <p style={styles.yourAnswer}>Your answer: <em>skipped</em></p>
                )}
                <p style={styles.correctAnswer}>Correct: {a.correct_choice_text}</p>
              </div>
            ))}
          </div>

          <div style={styles.resultActions}>
            <button style={styles.retakeBtn} onClick={handleRetake}>Retake Quiz</button>
            <button style={styles.backBtn} onClick={() => navigate("/")}>Back to Browse</button>
          </div>
        </div>
      </div>
    )
  }

  // ── Ready screen ───────────────────────────────────────────────────────
  if (phase === "ready") {
    const diffColor = DIFFICULTY_COLORS[quiz.difficulty ?? ""] ?? "#9399b2"
    return (
      <div style={styles.page}>
        <div style={styles.infoCard}>
          <button style={styles.backLink} onClick={() => navigate("/")}>← Back</button>

          <div style={styles.infoMeta}>
            {quiz.difficulty && (
              <span style={{ ...styles.badge, color: diffColor, borderColor: diffColor }}>
                {quiz.difficulty}
              </span>
            )}
            {quiz.category && <span style={styles.catTag}>{quiz.category}</span>}
          </div>

          <h1 style={styles.infoTitle}>{quiz.title}</h1>

          {quiz.description && <p style={styles.infoDesc}>{quiz.description}</p>}

          <div style={styles.infoStats}>
            <div style={styles.stat}>
              <span style={styles.statNum}>{quiz.questions.length}</span>
              <span style={styles.statLabel}>Questions</span>
            </div>
            <div style={styles.stat}>
              <span style={styles.statNum}>{quiz.creator_username}</span>
              <span style={styles.statLabel}>Created by</span>
            </div>
          </div>

          {error && <p style={styles.errorMsg}>{error}</p>}

          <button style={styles.startBtn} onClick={handleStart}>
            Start Quiz
          </button>
        </div>
      </div>
    )
  }

  // ── Taking screen ──────────────────────────────────────────────────────
  const answered = Object.keys(answers).length
  const total = quiz.questions.length

  return (
    <div style={styles.page}>
      <div style={styles.quizWrap}>
        {/* Progress header */}
        <div style={styles.progressBar}>
          <span style={styles.progressLabel}>{quiz.title}</span>
          <span style={styles.progressCount}>{answered} / {total} answered</span>
        </div>
        <div style={styles.progressTrack}>
          <div style={{ ...styles.progressFill, width: `${(answered / total) * 100}%` }} />
        </div>

        {/* Questions */}
        <div style={styles.questionList}>
          {quiz.questions.map((q, qi) => {
            const selected = answers[q.id]
            return (
              <div key={q.id} style={styles.questionCard}>
                <p style={styles.questionText}>
                  <span style={styles.qNum2}>{qi + 1}.</span> {q.text}
                </p>
                <div style={styles.choiceList}>
                  {q.choices.map((c) => {
                    const isSelected = selected === c.id
                    return (
                      <button
                        key={c.id}
                        style={{
                          ...styles.choiceBtn,
                          ...(isSelected ? styles.choiceBtnSelected : {}),
                        }}
                        onClick={() => handleSelect(q.id, c.id)}
                      >
                        {isSelected && <span style={styles.choiceDot}>●</span>}
                        {c.text}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        {error && <p style={styles.errorMsg}>{error}</p>}

        <div style={styles.submitRow}>
          <button style={styles.cancelBtn} onClick={handleRetake}>Cancel</button>
          <button style={styles.submitBtn} onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Submitting…" : "Submit Quiz"}
          </button>
        </div>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: "2rem",
    maxWidth: "760px",
    margin: "0 auto",
  },
  errorMsg: {
    color: "#f38ba8",
    padding: "1rem",
    textAlign: "center",
  },

  // ── Ready ──
  infoCard: {
    background: "#313244",
    borderRadius: "16px",
    padding: "2.5rem",
    border: "1px solid #45475a",
    display: "flex",
    flexDirection: "column",
    gap: "1.1rem",
  },
  backLink: {
    background: "none",
    border: "none",
    color: "#9399b2",
    cursor: "pointer",
    fontSize: "0.875rem",
    padding: 0,
    textAlign: "left",
    marginBottom: "0.5rem",
  },
  infoMeta: { display: "flex", gap: "0.5rem", flexWrap: "wrap" },
  badge: {
    fontSize: "0.78rem",
    border: "1px solid",
    borderRadius: "4px",
    padding: "2px 8px",
    textTransform: "capitalize",
  },
  catTag: {
    fontSize: "0.78rem",
    color: "#9399b2",
    background: "#1e1e2e",
    borderRadius: "4px",
    padding: "2px 8px",
  },
  infoTitle: {
    color: "#cdd6f4",
    fontSize: "1.6rem",
    fontWeight: 700,
    margin: 0,
  },
  infoDesc: { color: "#9399b2", fontSize: "0.95rem", margin: 0, lineHeight: 1.6 },
  infoStats: { display: "flex", gap: "2rem", paddingTop: "0.5rem" },
  stat: { display: "flex", flexDirection: "column", gap: "2px" },
  statNum: { color: "#cba6f7", fontWeight: 700, fontSize: "1.1rem" },
  statLabel: { color: "#6c7086", fontSize: "0.78rem" },
  startBtn: {
    background: "#cba6f7",
    color: "#1e1e2e",
    border: "none",
    borderRadius: "10px",
    padding: "13px",
    fontWeight: 700,
    fontSize: "1rem",
    cursor: "pointer",
    marginTop: "0.5rem",
  },

  // ── Taking ──
  quizWrap: { display: "flex", flexDirection: "column", gap: "1.25rem" },
  progressBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressLabel: { color: "#cdd6f4", fontWeight: 600, fontSize: "1rem" },
  progressCount: { color: "#9399b2", fontSize: "0.85rem" },
  progressTrack: {
    height: "4px",
    background: "#45475a",
    borderRadius: "2px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    background: "#cba6f7",
    borderRadius: "2px",
    transition: "width 0.2s",
  },
  questionList: { display: "flex", flexDirection: "column", gap: "1rem" },
  questionCard: {
    background: "#313244",
    borderRadius: "12px",
    padding: "1.25rem",
    border: "1px solid #45475a",
  },
  questionText: {
    color: "#cdd6f4",
    fontSize: "0.95rem",
    lineHeight: 1.5,
    margin: "0 0 1rem",
  },
  qNum2: { color: "#cba6f7", fontWeight: 700, marginRight: "6px" },
  choiceList: { display: "flex", flexDirection: "column", gap: "0.5rem" },
  choiceBtn: {
    background: "#1e1e2e",
    border: "1px solid #45475a",
    color: "#cdd6f4",
    borderRadius: "8px",
    padding: "10px 14px",
    textAlign: "left",
    cursor: "pointer",
    fontSize: "0.9rem",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    transition: "border-color 0.1s, background 0.1s",
  },
  choiceBtnSelected: {
    borderColor: "#cba6f7",
    background: "rgba(203,166,247,0.12)",
    color: "#cba6f7",
  },
  choiceDot: { fontSize: "0.6rem", flexShrink: 0 },
  submitRow: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "1rem",
    paddingTop: "0.5rem",
  },
  cancelBtn: {
    background: "none",
    border: "1px solid #585b70",
    color: "#9399b2",
    borderRadius: "8px",
    padding: "10px 20px",
    cursor: "pointer",
    fontSize: "0.9rem",
  },
  submitBtn: {
    background: "#cba6f7",
    color: "#1e1e2e",
    border: "none",
    borderRadius: "8px",
    padding: "10px 24px",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: "0.9rem",
  },

  // ── Results ──
  resultsCard: {
    background: "#313244",
    borderRadius: "16px",
    padding: "2.5rem",
    border: "1px solid #45475a",
    display: "flex",
    flexDirection: "column",
    gap: "1.25rem",
  },
  resultsTitle: { color: "#cdd6f4", margin: 0, fontSize: "1.4rem" },
  resultsQuizName: { color: "#9399b2", margin: 0, fontSize: "0.9rem" },
  scoreBig: {
    display: "flex",
    alignItems: "baseline",
    gap: "1rem",
  },
  scoreNum: { fontSize: "3.5rem", fontWeight: 800, lineHeight: 1 },
  scoreFraction: { color: "#9399b2", fontSize: "1rem" },
  barTrack: {
    height: "8px",
    background: "#1e1e2e",
    borderRadius: "4px",
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: "4px", transition: "width 0.4s" },
  breakdown: { display: "flex", flexDirection: "column", gap: "0.75rem" },
  answerRow: {
    borderLeft: "3px solid",
    paddingLeft: "1rem",
    display: "flex",
    flexDirection: "column",
    gap: "3px",
  },
  answerHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  qNum: { color: "#6c7086", fontSize: "0.78rem" },
  qText: { color: "#cdd6f4", margin: 0, fontSize: "0.9rem", lineHeight: 1.4 },
  yourAnswer: { color: "#f38ba8", margin: 0, fontSize: "0.82rem" },
  correctAnswer: { color: "#a6e3a1", margin: 0, fontSize: "0.82rem" },
  resultActions: { display: "flex", gap: "1rem", paddingTop: "0.5rem" },
  retakeBtn: {
    background: "#cba6f7",
    color: "#1e1e2e",
    border: "none",
    borderRadius: "8px",
    padding: "10px 22px",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: "0.9rem",
  },
  backBtn: {
    background: "none",
    border: "1px solid #585b70",
    color: "#9399b2",
    borderRadius: "8px",
    padding: "10px 22px",
    cursor: "pointer",
    fontSize: "0.9rem",
  },
}
