import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from "./context/AuthContext"
import ProtectedRoute from "./components/ProtectedRoute"
import Navbar from "./components/Navbar"
import LoginPage from "./pages/LoginPage"
import DashboardPage from "./pages/DashboardPage"
import QuizPage from "./pages/QuizPage"
import CreateQuizPage from "./pages/CreateQuizPage"
import ProfilePage from "./pages/ProfilePage"

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected — all share the Navbar layout */}
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Navbar />
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/quiz/:id" element={<QuizPage />} />
                  <Route path="/create" element={<CreateQuizPage />} />
                  <Route path="/profile/:userId" element={<ProfilePage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
