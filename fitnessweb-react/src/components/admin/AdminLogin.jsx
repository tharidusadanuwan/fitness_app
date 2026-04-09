"use client"

import { useState } from "react"
import { ArrowLeft } from "lucide-react"
import "../../App.css"

export default function AdminLogin({ onAdminLogin, onBackToHome }) {
  const [activeTab, setActiveTab] = useState("login")
  const [loginData, setLoginData] = useState({
    email: "",
    password: "",
  })
  const [registerData, setRegisterData] = useState({
    username: "",
    email: "",
    password: "",
  })
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const response = await fetch("http://localhost:5000/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(loginData),
      })

      const data = await response.json()

      if (response.ok) {
        localStorage.setItem("adminToken", data.token)
        onAdminLogin(data.admin)
      } else {
        setError(data.message || "Login failed")
      }
    } catch (error) {
      console.error("Admin login error:", error)
      setError("Failed to connect to server")
    } finally {
      setIsLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const response = await fetch("http://localhost:5000/api/admin/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(registerData),
      })

      const data = await response.json()

      if (response.ok) {
        localStorage.setItem("adminToken", data.token)
        onAdminLogin(data.admin)
      } else {
        setError(data.message || "Registration failed")
      }
    } catch (error) {
      console.error("Admin registration error:", error)
      setError("Failed to connect to server")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-container" style={{ maxWidth: "450px", margin: "20px" }}>
        <button
          onClick={onBackToHome}
          className="nav-link"
          style={{
            display: "flex",
            alignItems: "center",
            marginBottom: "1rem",
            color: "#6b7280",
          }}
        >
          <ArrowLeft className="h-4 w-4" style={{ marginRight: "0.5rem" }} />
          Back
        </button>

        <div className="modal-header">
          <h2 className="modal-title">Admin Portal</h2>
        </div>

        <div className="modal-body">
          {error && (
            <div
              style={{
                marginBottom: "1rem",
                padding: "0.75rem",
                backgroundColor: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: "8px",
                color: "#dc2626",
                fontSize: "0.875rem",
              }}
            >
              {error}
            </div>
          )}

          <div className="auth-tabs">
            <button
              className={activeTab === "login" ? "auth-tab auth-tab-active" : "auth-tab"}
              onClick={() => {
                setActiveTab("login")
                setError("")
              }}
            >
              Login
            </button>
            <button
              className={activeTab === "register" ? "auth-tab auth-tab-active" : "auth-tab"}
              onClick={() => {
                setActiveTab("register")
                setError("")
              }}
            >
              Register
            </button>
          </div>

          {activeTab === "login" ? (
            <form onSubmit={handleLogin} className="auth-form">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <button type="submit" disabled={isLoading} className="auth-submit-btn">
                {isLoading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="auth-form">
              <div className="form-group">
                <label className="form-label">Username</label>
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={registerData.username}
                  onChange={(e) => setRegisterData({ ...registerData, username: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={registerData.email}
                  onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  type="password"
                  placeholder="Create a password"
                  value={registerData.password}
                  onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <button type="submit" disabled={isLoading} className="auth-submit-btn">
                {isLoading ? "Creating account..." : "Create Account"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
