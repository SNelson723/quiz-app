import { useNavigate } from "react-router-dom"
import type { QuizSummary } from "../types"

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: "#a6e3a1",
  intermediate: "#fab387",
  advanced: "#f38ba8",
}

interface Props {
  quiz: QuizSummary
  onDelete?: (id: number) => void
}

export default function QuizCard({ quiz, onDelete }: Props) {
  const navigate = useNavigate()
  const diffColor = DIFFICULTY_COLORS[quiz.difficulty ?? ""] ?? "#9399b2"

  return (
    <div style={styles.card} onClick={() => navigate(`/quiz/${quiz.id}`)}>
      <div style={styles.header}>
        <span style={{ ...styles.badge, color: diffColor, borderColor: diffColor }}>
          {quiz.difficulty ?? "—"}
        </span>
        {quiz.category && <span style={styles.category}>{quiz.category}</span>}
      </div>

      <h3 style={styles.title}>{quiz.title}</h3>

      {quiz.description && (
        <p style={styles.desc}>{quiz.description}</p>
      )}

      <div style={styles.footer}>
        <span style={styles.meta}>{quiz.question_count} questions</span>
        <span style={styles.meta}>by {quiz.creator_username}</span>
        {onDelete && (
          <button
            style={styles.deleteBtn}
            onClick={(e) => { e.stopPropagation(); onDelete(quiz.id) }}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: "#313244",
    borderRadius: "12px",
    padding: "1.25rem",
    cursor: "pointer",
    border: "1px solid #45475a",
    display: "flex",
    flexDirection: "column",
    gap: "0.6rem",
    transition: "border-color 0.15s",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    flexWrap: "wrap",
  },
  badge: {
    fontSize: "0.75rem",
    border: "1px solid",
    borderRadius: "4px",
    padding: "2px 7px",
    textTransform: "capitalize",
  },
  category: {
    fontSize: "0.75rem",
    color: "#9399b2",
    background: "#1e1e2e",
    borderRadius: "4px",
    padding: "2px 7px",
  },
  title: {
    color: "#cdd6f4",
    fontSize: "1rem",
    fontWeight: 600,
    margin: 0,
    lineHeight: 1.3,
  },
  desc: {
    color: "#9399b2",
    fontSize: "0.83rem",
    margin: 0,
    lineHeight: 1.5,
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  },
  footer: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    marginTop: "auto",
    paddingTop: "0.5rem",
    borderTop: "1px solid #45475a",
    flexWrap: "wrap",
  },
  meta: {
    fontSize: "0.78rem",
    color: "#6c7086",
  },
  deleteBtn: {
    marginLeft: "auto",
    background: "none",
    border: "1px solid #f38ba8",
    color: "#f38ba8",
    borderRadius: "5px",
    padding: "2px 10px",
    cursor: "pointer",
    fontSize: "0.78rem",
  },
}
