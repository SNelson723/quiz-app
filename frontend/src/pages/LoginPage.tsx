import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { login, register } from "../api/auth"

type Mode = "login" | "register"

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login")
  const [identifier, setIdentifier] = useState("")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const { setAuth } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      if (mode === "login") {
        const res = await login(identifier, password)
        setAuth(res.data.user, res.data.access_token)
      } else {
        const res = await register(username, email, password)
        setAuth(res.data.user, res.data.access_token)
      }
      navigate("/")
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(msg ?? "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  const toggle = () => {
    setMode((m) => (m === "login" ? "register" : "login"))
    setError("")
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>QuizApp</h1>
        <p style={styles.subtitle}>
          {mode === "login" ? "Sign in to your account" : "Create a new account"}
        </p>

        <div style={styles.tabs}>
          <button style={{ ...styles.tab, ...(mode === "login" ? styles.tabActive : {}) }} onClick={() => setMode("login")}>
            Log in
          </button>
          <button style={{ ...styles.tab, ...(mode === "register" ? styles.tabActive : {}) }} onClick={() => setMode("register")}>
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          {mode === "register" && (
            <label style={styles.label}>
              Username
              <input style={styles.input} value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" />
            </label>
          )}

          {mode === "login" ? (
            <label style={styles.label}>
              Username or email
              <input style={styles.input} value={identifier} onChange={(e) => setIdentifier(e.target.value)} required autoComplete="username" />
            </label>
          ) : (
            <label style={styles.label}>
              Email
              <input style={styles.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </label>
          )}

          <label style={styles.label}>
            Password
            <input style={styles.input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete={mode === "login" ? "current-password" : "new-password"} />
          </label>

          {error && <p style={styles.error}>{error}</p>}

          <button type="submit" style={styles.submit} disabled={loading}>
            {loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        <p style={styles.switchText}>
          {mode === "login" ? "Don't have an account? " : "Already have an account? "}
          <button onClick={toggle} style={styles.switchBtn}>
            {mode === "login" ? "Register" : "Log in"}
          </button>
        </p>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#1e1e2e",
  },
  card: {
    background: "#313244",
    padding: "2.5rem",
    borderRadius: "12px",
    width: "100%",
    maxWidth: "400px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
  },
  title: {
    color: "#cba6f7",
    margin: "0 0 4px",
    fontSize: "1.8rem",
    textAlign: "center",
  },
  subtitle: {
    color: "#9399b2",
    textAlign: "center",
    margin: "0 0 1.5rem",
    fontSize: "0.9rem",
  },
  tabs: {
    display: "flex",
    background: "#1e1e2e",
    borderRadius: "8px",
    padding: "4px",
    marginBottom: "1.5rem",
  },
  tab: {
    flex: 1,
    padding: "8px",
    border: "none",
    background: "transparent",
    color: "#9399b2",
    cursor: "pointer",
    borderRadius: "6px",
    fontSize: "0.9rem",
  },
  tabActive: {
    background: "#45475a",
    color: "#cdd6f4",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    color: "#cdd6f4",
    fontSize: "0.875rem",
  },
  input: {
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #585b70",
    background: "#1e1e2e",
    color: "#cdd6f4",
    fontSize: "0.95rem",
    outline: "none",
  },
  error: {
    color: "#f38ba8",
    fontSize: "0.85rem",
    margin: 0,
    padding: "8px 12px",
    background: "rgba(243,139,168,0.1)",
    borderRadius: "6px",
  },
  submit: {
    padding: "11px",
    background: "#cba6f7",
    color: "#1e1e2e",
    border: "none",
    borderRadius: "8px",
    fontWeight: 700,
    fontSize: "0.95rem",
    cursor: "pointer",
    marginTop: "4px",
  },
  switchText: {
    textAlign: "center",
    color: "#9399b2",
    fontSize: "0.85rem",
    marginTop: "1.25rem",
    marginBottom: 0,
  },
  switchBtn: {
    background: "none",
    border: "none",
    color: "#cba6f7",
    cursor: "pointer",
    fontSize: "0.85rem",
    padding: 0,
  },
}
