import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { getProfile } from "../api/attempts"
import { useAuth } from "../context/AuthContext"
import Spinner from "../components/Spinner"
import type { UserProfile, QuizBest, AttemptSummary } from "../types"

function scoreColor(score: number) {
  if (score >= 80) return "#a6e3a1"
  if (score >= 50) return "#fab387"
  return "#f38ba8"
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div style={statCardStyles.card}>
      <span style={statCardStyles.value}>{value}</span>
      <span style={statCardStyles.label}>{label}</span>
      {sub && <span style={statCardStyles.sub}>{sub}</span>}
    </div>
  )
}

const statCardStyles: Record<string, React.CSSProperties> = {
  card: {
    background: "#313244",
    border: "1px solid #45475a",
    borderRadius: "10px",
    padding: "1.1rem 1.25rem",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  value: { color: "#cba6f7", fontSize: "1.8rem", fontWeight: 800, lineHeight: 1 },
  label: { color: "#9399b2", fontSize: "0.8rem" },
  sub: { color: "#6c7086", fontSize: "0.75rem" },
}

function ScoreBar({ score }: { score: number }) {
  const color = scoreColor(score)
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flex: 1 }}>
      <div style={{ flex: 1, height: "6px", background: "#1e1e2e", borderRadius: "3px", overflow: "hidden" }}>
        <div style={{ width: `${score}%`, height: "100%", background: color, borderRadius: "3px" }} />
      </div>
      <span style={{ color, fontSize: "0.82rem", fontWeight: 700, minWidth: "3.5rem", textAlign: "right" }}>
        {score}%
      </span>
    </div>
  )
}

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>()
  const { user: currentUser } = useAuth()
  const navigate = useNavigate()

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!userId) return
    getProfile(Number(userId))
      .then((r) => setProfile(r.data))
      .catch(() => setError("Could not load profile."))
      .finally(() => setLoading(false))
  }, [userId])

  if (loading) return <Spinner />
  if (error || !profile) return <p style={styles.errorMsg}>{error || "Profile not found."}</p>

  const isOwnProfile = currentUser?.id === profile.id
  const completionRate = profile.total_attempts > 0
    ? Math.round((profile.completed_attempts / profile.total_attempts) * 100)
    : 0

  return (
    <div style={styles.page}>

      {/* ── Header ── */}
      <div style={styles.profileHeader}>
        <div style={styles.avatar}>
          {profile.username[0].toUpperCase()}
        </div>
        <div style={styles.profileInfo}>
          <h2 style={styles.username}>{profile.username}</h2>
          <div style={styles.metaRow}>
            {profile.role === "admin" && <span style={styles.adminBadge}>admin</span>}
            <span style={styles.joinDate}>Joined {formatDate(profile.created_at)}</span>
          </div>
        </div>
        {isOwnProfile && (
          <button style={styles.browsBtn} onClick={() => navigate("/")}>
            Browse Quizzes →
          </button>
        )}
      </div>

      {/* ── Stat cards ── */}
      <div style={styles.statsGrid}>
        <StatCard
          label="Quizzes Completed"
          value={profile.completed_attempts}
          sub={`${profile.total_attempts} started`}
        />
        <StatCard
          label="Average Score"
          value={profile.average_score != null ? `${profile.average_score}%` : "—"}
          sub={profile.completed_attempts > 0 ? `across ${profile.completed_attempts} attempts` : "No attempts yet"}
        />
        <StatCard
          label="Quizzes Created"
          value={profile.quizzes_created}
        />
        <StatCard
          label="Completion Rate"
          value={`${completionRate}%`}
          sub={profile.total_attempts > 0 ? `${profile.completed_attempts} of ${profile.total_attempts} finished` : "No attempts yet"}
        />
      </div>

      <div style={styles.columns}>

        {/* ── Best per quiz ── */}
        <section style={styles.section}>
          <h3 style={styles.sectionTitle}>Best Scores by Quiz</h3>
          {profile.best_per_quiz.length === 0 ? (
            <p style={styles.empty}>No completed quizzes yet.</p>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Quiz</th>
                  <th style={{ ...styles.th, textAlign: "center" }}>Attempts</th>
                  <th style={{ ...styles.th, minWidth: "180px" }}>Best Score</th>
                  <th style={{ ...styles.th, minWidth: "180px" }}>Latest Score</th>
                </tr>
              </thead>
              <tbody>
                {profile.best_per_quiz.map((item: QuizBest) => (
                  <tr
                    key={item.quiz_id}
                    style={styles.tr}
                    onClick={() => navigate(`/quiz/${item.quiz_id}`)}
                  >
                    <td style={styles.td}>
                      <span style={styles.quizLink}>{item.quiz_title}</span>
                    </td>
                    <td style={{ ...styles.td, textAlign: "center", color: "#9399b2" }}>
                      {item.attempts}
                    </td>
                    <td style={styles.td}>
                      <ScoreBar score={item.best_score} />
                    </td>
                    <td style={styles.td}>
                      <ScoreBar score={item.latest_score} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* ── Recent attempts ── */}
        <section style={styles.section}>
          <h3 style={styles.sectionTitle}>Recent Attempts</h3>
          {profile.recent_attempts.length === 0 ? (
            <p style={styles.empty}>No attempts yet.</p>
          ) : (
            <div style={styles.attemptList}>
              {profile.recent_attempts.map((a: AttemptSummary) => (
                <div
                  key={a.id}
                  style={styles.attemptRow}
                  onClick={() => navigate(`/quiz/${a.quiz_id}`)}
                >
                  <div style={styles.attemptLeft}>
                    <span style={styles.attemptTitle}>{a.quiz_title}</span>
                    <span style={styles.attemptDate}>{formatDate(a.started_at)}</span>
                  </div>
                  <div style={styles.attemptRight}>
                    {a.score != null ? (
                      <span style={{ color: scoreColor(a.score), fontWeight: 700, fontSize: "0.9rem" }}>
                        {a.score}%
                      </span>
                    ) : (
                      <span style={styles.incomplete}>in progress</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: "2rem",
    maxWidth: "1100px",
    margin: "0 auto",
    display: "flex",
    flexDirection: "column",
    gap: "1.75rem",
  },
  errorMsg: { color: "#f38ba8", textAlign: "center", padding: "3rem" },

  // Header
  profileHeader: {
    display: "flex",
    alignItems: "center",
    gap: "1.25rem",
  },
  avatar: {
    width: "56px",
    height: "56px",
    borderRadius: "50%",
    background: "#cba6f7",
    color: "#1e1e2e",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "1.5rem",
    fontWeight: 800,
    flexShrink: 0,
  },
  profileInfo: { display: "flex", flexDirection: "column", gap: "4px" },
  username: { color: "#cdd6f4", margin: 0, fontSize: "1.4rem", fontWeight: 700 },
  metaRow: { display: "flex", alignItems: "center", gap: "0.5rem" },
  adminBadge: {
    background: "#f9e2af",
    color: "#1e1e2e",
    borderRadius: "4px",
    padding: "1px 7px",
    fontSize: "0.72rem",
    fontWeight: 700,
    textTransform: "uppercase",
  },
  joinDate: { color: "#6c7086", fontSize: "0.82rem" },
  browsBtn: {
    marginLeft: "auto",
    background: "none",
    border: "1px solid #585b70",
    color: "#9399b2",
    borderRadius: "8px",
    padding: "8px 14px",
    cursor: "pointer",
    fontSize: "0.875rem",
  },

  // Stats
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
    gap: "1rem",
  },

  // Columns
  columns: {
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem",
  },

  // Section
  section: {
    background: "#313244",
    border: "1px solid #45475a",
    borderRadius: "12px",
    padding: "1.5rem",
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  sectionTitle: { color: "#cdd6f4", margin: 0, fontSize: "0.95rem", fontWeight: 600 },
  empty: { color: "#6c7086", fontSize: "0.875rem" },

  // Table
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    color: "#6c7086",
    fontSize: "0.75rem",
    fontWeight: 600,
    textAlign: "left",
    padding: "0 0.75rem 0.75rem",
    borderBottom: "1px solid #45475a",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },
  tr: { cursor: "pointer" },
  td: {
    padding: "0.75rem",
    borderBottom: "1px solid #1e1e2e",
    verticalAlign: "middle",
  },
  quizLink: { color: "#cdd6f4", fontSize: "0.875rem" },

  // Attempt list
  attemptList: { display: "flex", flexDirection: "column", gap: "0.5rem" },
  attemptRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0.6rem 0.75rem",
    borderRadius: "8px",
    cursor: "pointer",
    background: "#1e1e2e",
    gap: "1rem",
  },
  attemptLeft: { display: "flex", flexDirection: "column", gap: "2px", overflow: "hidden" },
  attemptTitle: {
    color: "#cdd6f4",
    fontSize: "0.875rem",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  attemptDate: { color: "#6c7086", fontSize: "0.75rem" },
  attemptRight: { flexShrink: 0 },
  incomplete: { color: "#6c7086", fontSize: "0.82rem", fontStyle: "italic" },
}
