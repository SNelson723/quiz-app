import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { listQuizzes, deleteQuiz } from "../api/quizzes"
import { getFeed } from "../api/feed"
import { useAuth } from "../context/AuthContext"
import QuizCard from "../components/QuizCard"
import Spinner from "../components/Spinner"
import type { QuizSummary, FeedItem } from "../types"

const DIFFICULTIES = ["beginner", "intermediate", "advanced"]
const CATEGORIES = ["Cloud / DevOps", "Programming", "Web Development"]

function scoreColor(score: number) {
  if (score >= 80) return "#a6e3a1"
  if (score >= 50) return "#fab387"
  return "#f38ba8"
}

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return "just now"
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()

  const [quizzes, setQuizzes] = useState<QuizSummary[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [category, setCategory] = useState("")
  const [difficulty, setDifficulty] = useState("")
  const [feed, setFeed] = useState<FeedItem[]>([])
  const [loading, setLoading] = useState(true)
  const [feedLoading, setFeedLoading] = useState(true)

  const PAGE_SIZE = 9

  const loadQuizzes = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listQuizzes(page, PAGE_SIZE, category || undefined, difficulty || undefined)
      setQuizzes(res.data.items)
      setTotal(res.data.total)
    } finally {
      setLoading(false)
    }
  }, [page, category, difficulty])

  useEffect(() => { loadQuizzes() }, [loadQuizzes])

  useEffect(() => {
    getFeed(15)
      .then((r) => setFeed(r.data))
      .finally(() => setFeedLoading(false))
  }, [])

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this quiz? This cannot be undone.")) return
    await deleteQuiz(id)
    loadQuizzes()
  }

  const handleFilterChange = (newCat: string, newDiff: string) => {
    setCategory(newCat)
    setDifficulty(newDiff)
    setPage(1)
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div style={styles.layout}>
      {/* ── Main column ── */}
      <div style={styles.main}>
        <div style={styles.topBar}>
          <h2 style={styles.heading}>Browse Quizzes</h2>
          <button style={styles.createBtn} onClick={() => navigate("/create")}>
            + Create Quiz
          </button>
        </div>

        {/* Filters */}
        <div style={styles.filters}>
          <select
            style={styles.select}
            value={category}
            onChange={(e) => handleFilterChange(e.target.value, difficulty)}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            style={styles.select}
            value={difficulty}
            onChange={(e) => handleFilterChange(category, e.target.value)}
          >
            <option value="">All difficulties</option>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          {(category || difficulty) && (
            <button style={styles.clearBtn} onClick={() => handleFilterChange("", "")}>
              Clear filters
            </button>
          )}
          <span style={styles.totalLabel}>{total} quiz{total !== 1 ? "zes" : ""}</span>
        </div>

        {/* Grid */}
        {loading ? (
          <Spinner />
        ) : quizzes.length === 0 ? (
          <p style={styles.empty}>No quizzes found.</p>
        ) : (
          <div style={styles.grid}>
            {quizzes.map((q) => (
              <QuizCard
                key={q.id}
                quiz={q}
                onDelete={isAdmin || q.creator_id === user?.id ? handleDelete : undefined}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={styles.pagination}>
            <button
              style={styles.pageBtn}
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Prev
            </button>
            <span style={styles.pageInfo}>Page {page} of {totalPages}</span>
            <button
              style={styles.pageBtn}
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* ── Sidebar ── */}
      <aside style={styles.sidebar}>
        <h3 style={styles.sideHeading}>Recent Activity</h3>
        {feedLoading ? (
          <Spinner />
        ) : feed.length === 0 ? (
          <p style={styles.empty}>No activity yet. Take a quiz!</p>
        ) : (
          <ul style={styles.feedList}>
            {feed.map((item) => (
              <li
                key={item.attempt_id}
                style={styles.feedItem}
                onClick={() => navigate(`/quiz/${item.quiz_id}`)}
              >
                <div style={styles.feedTop}>
                  <span style={styles.feedUser}>{item.username}</span>
                  <span style={styles.feedTime}>{timeAgo(item.completed_at)}</span>
                </div>
                <div style={styles.feedBottom}>
                  <span style={styles.feedQuiz}>{item.quiz_title}</span>
                  <span style={{ ...styles.feedScore, color: scoreColor(item.score) }}>
                    {item.score}%
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  layout: {
    display: "grid",
    gridTemplateColumns: "1fr 280px",
    gap: "2rem",
    padding: "2rem",
    maxWidth: "1200px",
    margin: "0 auto",
    alignItems: "start",
  },
  main: {
    display: "flex",
    flexDirection: "column",
    gap: "1.25rem",
  },
  topBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heading: {
    color: "#cdd6f4",
    fontSize: "1.4rem",
    fontWeight: 700,
    margin: 0,
  },
  createBtn: {
    background: "#cba6f7",
    color: "#1e1e2e",
    border: "none",
    borderRadius: "8px",
    padding: "8px 16px",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: "0.9rem",
  },
  filters: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    flexWrap: "wrap",
  },
  select: {
    background: "#313244",
    color: "#cdd6f4",
    border: "1px solid #45475a",
    borderRadius: "8px",
    padding: "7px 12px",
    fontSize: "0.875rem",
    cursor: "pointer",
  },
  clearBtn: {
    background: "none",
    border: "1px solid #585b70",
    color: "#9399b2",
    borderRadius: "8px",
    padding: "7px 12px",
    fontSize: "0.875rem",
    cursor: "pointer",
  },
  totalLabel: {
    color: "#6c7086",
    fontSize: "0.85rem",
    marginLeft: "auto",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
    gap: "1rem",
  },
  empty: {
    color: "#6c7086",
    padding: "2rem 0",
  },
  pagination: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "1rem",
    paddingTop: "0.5rem",
  },
  pageBtn: {
    background: "#313244",
    border: "1px solid #45475a",
    color: "#cdd6f4",
    borderRadius: "8px",
    padding: "7px 16px",
    cursor: "pointer",
    fontSize: "0.875rem",
  },
  pageInfo: {
    color: "#9399b2",
    fontSize: "0.875rem",
  },
  sidebar: {
    background: "#313244",
    borderRadius: "12px",
    padding: "1.25rem",
    border: "1px solid #45475a",
    position: "sticky",
    top: "72px",
  },
  sideHeading: {
    color: "#cdd6f4",
    fontSize: "0.95rem",
    fontWeight: 600,
    margin: "0 0 1rem",
    paddingBottom: "0.75rem",
    borderBottom: "1px solid #45475a",
  },
  feedList: {
    listStyle: "none",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  feedItem: {
    cursor: "pointer",
    padding: "0.6rem 0",
    borderBottom: "1px solid #1e1e2e",
    display: "flex",
    flexDirection: "column",
    gap: "3px",
  },
  feedTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  feedUser: {
    color: "#cba6f7",
    fontSize: "0.82rem",
    fontWeight: 600,
  },
  feedTime: {
    color: "#6c7086",
    fontSize: "0.75rem",
  },
  feedBottom: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  feedQuiz: {
    color: "#cdd6f4",
    fontSize: "0.82rem",
    flex: 1,
    marginRight: "0.5rem",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  feedScore: {
    fontSize: "0.82rem",
    fontWeight: 700,
    flexShrink: 0,
  },
}
