import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

export default function Navbar() {
  const { user, clearAuth } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    clearAuth()
    navigate("/login")
  }

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.brand}>QuizApp</Link>
      <div style={styles.links}>
        {user ? (
          <>
            <Link to="/" style={styles.link}>Browse</Link>
            <Link to="/create" style={styles.link}>Create</Link>
            <Link to={`/profile/${user.id}`} style={styles.link}>{user.username}</Link>
            <button onClick={handleLogout} style={styles.btn}>Log out</button>
          </>
        ) : (
          <Link to="/login" style={styles.link}>Log in</Link>
        )}
      </div>
    </nav>
  )
}

const styles: Record<string, React.CSSProperties> = {
  nav: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 2rem",
    height: "56px",
    background: "#1e1e2e",
    borderBottom: "1px solid #313244",
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  brand: {
    color: "#cba6f7",
    fontWeight: 700,
    fontSize: "1.2rem",
    textDecoration: "none",
  },
  links: {
    display: "flex",
    alignItems: "center",
    gap: "1.5rem",
  },
  link: {
    color: "#cdd6f4",
    textDecoration: "none",
    fontSize: "0.9rem",
  },
  btn: {
    background: "none",
    border: "1px solid #585b70",
    color: "#cdd6f4",
    padding: "4px 12px",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "0.9rem",
  },
}
