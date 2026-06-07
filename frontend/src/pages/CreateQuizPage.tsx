import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { createQuiz } from "../api/quizzes"

interface ChoiceDraft {
  id: string // local key only
  text: string
  is_correct: boolean
}

interface QuestionDraft {
  id: string // local key only
  text: string
  choices: ChoiceDraft[]
}

function makeId() {
  return Math.random().toString(36).slice(2)
}

function emptyChoice(is_correct = false): ChoiceDraft {
  return { id: makeId(), text: "", is_correct }
}

function emptyQuestion(): QuestionDraft {
  return {
    id: makeId(),
    text: "",
    choices: [emptyChoice(true), emptyChoice(), emptyChoice(), emptyChoice()],
  }
}

const DIFFICULTIES = ["beginner", "intermediate", "advanced"]
const CATEGORIES = ["Cloud / DevOps", "Programming", "Web Development", "Science", "History", "Other"]

export default function CreateQuizPage() {
  const navigate = useNavigate()

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("")
  const [difficulty, setDifficulty] = useState("")
  const [questions, setQuestions] = useState<QuestionDraft[]>([emptyQuestion()])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  // ── Question helpers ───────────────────────────────────────────────────

  const updateQuestion = (qid: string, text: string) =>
    setQuestions((qs) => qs.map((q) => q.id === qid ? { ...q, text } : q))

  const addQuestion = () =>
    setQuestions((qs) => [...qs, emptyQuestion()])

  const removeQuestion = (qid: string) =>
    setQuestions((qs) => qs.filter((q) => q.id !== qid))

  // ── Choice helpers ─────────────────────────────────────────────────────

  const updateChoiceText = (qid: string, cid: string, text: string) =>
    setQuestions((qs) =>
      qs.map((q) =>
        q.id === qid
          ? { ...q, choices: q.choices.map((c) => c.id === cid ? { ...c, text } : c) }
          : q
      )
    )

  // Only one correct choice per question — selecting one deselects the rest
  const setCorrectChoice = (qid: string, cid: string) =>
    setQuestions((qs) =>
      qs.map((q) =>
        q.id === qid
          ? { ...q, choices: q.choices.map((c) => ({ ...c, is_correct: c.id === cid })) }
          : q
      )
    )

  const addChoice = (qid: string) =>
    setQuestions((qs) =>
      qs.map((q) =>
        q.id === qid ? { ...q, choices: [...q.choices, emptyChoice()] } : q
      )
    )

  const removeChoice = (qid: string, cid: string) =>
    setQuestions((qs) =>
      qs.map((q) =>
        q.id === qid
          ? { ...q, choices: q.choices.filter((c) => c.id !== cid) }
          : q
      )
    )

  // ── Validation ─────────────────────────────────────────────────────────

  function validate(): string | null {
    if (!title.trim()) return "Quiz title is required."
    if (questions.length === 0) return "Add at least one question."
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      if (!q.text.trim()) return `Question ${i + 1} has no text.`
      const nonEmpty = q.choices.filter((c) => c.text.trim())
      if (nonEmpty.length < 2) return `Question ${i + 1} needs at least 2 choices.`
      const correct = q.choices.filter((c) => c.is_correct && c.text.trim())
      if (correct.length !== 1) return `Question ${i + 1} must have exactly one correct choice.`
    }
    return null
  }

  // ── Submit ─────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    const err = validate()
    if (err) { setError(err); return }
    setError("")
    setSubmitting(true)
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        category: category || null,
        difficulty: difficulty || null,
        questions: questions.map((q, i) => ({
          text: q.text.trim(),
          order: i + 1,
          choices: q.choices
            .filter((c) => c.text.trim())
            .map((c) => ({ text: c.text.trim(), is_correct: c.is_correct })),
        })),
      }
      const res = await createQuiz(payload)
      navigate(`/quiz/${res.data.id}`)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg ?? "Failed to create quiz.")
    } finally {
      setSubmitting(false)
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <button style={styles.backBtn} onClick={() => navigate("/")}>← Back</button>
        <h2 style={styles.heading}>Create a Quiz</h2>
      </div>

      {/* Quiz metadata */}
      <section style={styles.section}>
        <h3 style={styles.sectionTitle}>Quiz Details</h3>

        <label style={styles.label}>
          Title *
          <input
            style={styles.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. AWS Fundamentals"
            maxLength={255}
          />
        </label>

        <label style={styles.label}>
          Description
          <textarea
            style={{ ...styles.input, ...styles.textarea }}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What will people learn from this quiz?"
            rows={3}
          />
        </label>

        <div style={styles.row}>
          <label style={{ ...styles.label, flex: 1 }}>
            Category
            <select style={styles.input} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">— none —</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>

          <label style={{ ...styles.label, flex: 1 }}>
            Difficulty
            <select style={styles.input} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="">— none —</option>
              {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
        </div>
      </section>

      {/* Questions */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <h3 style={styles.sectionTitle}>Questions <span style={styles.count}>({questions.length})</span></h3>
        </div>

        {questions.map((q, qi) => (
          <div key={q.id} style={styles.questionCard}>
            <div style={styles.questionTop}>
              <span style={styles.qLabel}>Q{qi + 1}</span>
              {questions.length > 1 && (
                <button style={styles.removeBtn} onClick={() => removeQuestion(q.id)}>
                  Remove
                </button>
              )}
            </div>

            <input
              style={styles.input}
              value={q.text}
              onChange={(e) => updateQuestion(q.id, e.target.value)}
              placeholder="Question text…"
            />

            <p style={styles.choiceHint}>
              Select the radio button next to the correct answer.
            </p>

            <div style={styles.choiceList}>
              {q.choices.map((c, ci) => (
                <div key={c.id} style={styles.choiceRow}>
                  <button
                    style={{
                      ...styles.radio,
                      ...(c.is_correct ? styles.radioSelected : {}),
                    }}
                    onClick={() => setCorrectChoice(q.id, c.id)}
                    title="Mark as correct"
                  >
                    {c.is_correct ? "●" : "○"}
                  </button>
                  <input
                    style={{ ...styles.input, ...styles.choiceInput }}
                    value={c.text}
                    onChange={(e) => updateChoiceText(q.id, c.id, e.target.value)}
                    placeholder={`Choice ${ci + 1}`}
                  />
                  {q.choices.length > 2 && (
                    <button
                      style={styles.removeChoiceBtn}
                      onClick={() => removeChoice(q.id, c.id)}
                      title="Remove choice"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>

            {q.choices.length < 6 && (
              <button style={styles.addChoiceBtn} onClick={() => addChoice(q.id)}>
                + Add choice
              </button>
            )}
          </div>
        ))}

        <button style={styles.addQuestionBtn} onClick={addQuestion}>
          + Add Question
        </button>
      </section>

      {/* Submit */}
      {error && <p style={styles.error}>{error}</p>}

      <div style={styles.actions}>
        <button style={styles.cancelBtn} onClick={() => navigate("/")}>Cancel</button>
        <button style={styles.publishBtn} onClick={handleSubmit} disabled={submitting}>
          {submitting ? "Publishing…" : `Publish Quiz (${questions.length} question${questions.length !== 1 ? "s" : ""})`}
        </button>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: "2rem",
    maxWidth: "760px",
    margin: "0 auto",
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem",
  },
  header: { display: "flex", alignItems: "center", gap: "1rem" },
  backBtn: {
    background: "none",
    border: "none",
    color: "#9399b2",
    cursor: "pointer",
    fontSize: "0.875rem",
    padding: 0,
  },
  heading: { color: "#cdd6f4", margin: 0, fontSize: "1.4rem" },
  section: {
    background: "#313244",
    borderRadius: "12px",
    padding: "1.5rem",
    border: "1px solid #45475a",
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  sectionHeader: { display: "flex", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { color: "#cdd6f4", margin: 0, fontSize: "1rem", fontWeight: 600 },
  count: { color: "#9399b2", fontWeight: 400 },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#cdd6f4",
    fontSize: "0.875rem",
  },
  row: { display: "flex", gap: "1rem" },
  input: {
    background: "#1e1e2e",
    border: "1px solid #45475a",
    borderRadius: "8px",
    color: "#cdd6f4",
    padding: "9px 12px",
    fontSize: "0.9rem",
    outline: "none",
    width: "100%",
  },
  textarea: { resize: "vertical", fontFamily: "inherit" },
  questionCard: {
    background: "#1e1e2e",
    borderRadius: "10px",
    padding: "1.25rem",
    border: "1px solid #45475a",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  questionTop: { display: "flex", alignItems: "center", justifyContent: "space-between" },
  qLabel: { color: "#cba6f7", fontWeight: 700, fontSize: "0.9rem" },
  removeBtn: {
    background: "none",
    border: "1px solid #f38ba8",
    color: "#f38ba8",
    borderRadius: "6px",
    padding: "3px 10px",
    cursor: "pointer",
    fontSize: "0.78rem",
  },
  choiceHint: { color: "#6c7086", fontSize: "0.78rem", margin: 0 },
  choiceList: { display: "flex", flexDirection: "column", gap: "0.5rem" },
  choiceRow: { display: "flex", alignItems: "center", gap: "0.5rem" },
  radio: {
    background: "none",
    border: "none",
    color: "#6c7086",
    fontSize: "1.1rem",
    cursor: "pointer",
    padding: "0 4px",
    flexShrink: 0,
    lineHeight: 1,
  },
  radioSelected: { color: "#a6e3a1" },
  choiceInput: { flex: 1, width: "auto" },
  removeChoiceBtn: {
    background: "none",
    border: "none",
    color: "#585b70",
    cursor: "pointer",
    fontSize: "0.85rem",
    padding: "0 4px",
    flexShrink: 0,
  },
  addChoiceBtn: {
    background: "none",
    border: "1px dashed #45475a",
    color: "#9399b2",
    borderRadius: "8px",
    padding: "7px",
    cursor: "pointer",
    fontSize: "0.85rem",
    textAlign: "center",
  },
  addQuestionBtn: {
    background: "none",
    border: "1px dashed #cba6f7",
    color: "#cba6f7",
    borderRadius: "8px",
    padding: "10px",
    cursor: "pointer",
    fontSize: "0.9rem",
    textAlign: "center",
  },
  error: {
    color: "#f38ba8",
    background: "rgba(243,139,168,0.1)",
    borderRadius: "8px",
    padding: "10px 14px",
    fontSize: "0.875rem",
    margin: 0,
  },
  actions: { display: "flex", justifyContent: "flex-end", gap: "1rem", paddingBottom: "2rem" },
  cancelBtn: {
    background: "none",
    border: "1px solid #585b70",
    color: "#9399b2",
    borderRadius: "8px",
    padding: "10px 20px",
    cursor: "pointer",
    fontSize: "0.9rem",
  },
  publishBtn: {
    background: "#cba6f7",
    color: "#1e1e2e",
    border: "none",
    borderRadius: "8px",
    padding: "10px 24px",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: "0.9rem",
  },
}
