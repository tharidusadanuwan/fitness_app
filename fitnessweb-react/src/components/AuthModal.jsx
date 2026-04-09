"use client"

import { useState } from "react"
import { X } from "lucide-react"

export default function AuthModal({ isOpen, onClose, mode, onLogin, onSwitchMode }) {
  const [isLoading, setIsLoading] = useState(false)
  const [loginData, setLoginData] = useState({ email: "", password: "", role: "user" })
  const [registerData, setRegisterData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "user",
  })
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [forgotPasswordStep, setForgotPasswordStep] = useState(1) // 1: email, 2: otp, 3: new password

  const handleLogin = async (e) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      let endpoint = "http://localhost:5000/api/login"
      if (loginData.role === "trainer") {
        endpoint = "http://localhost:5000/api/trainer/login"
      } else if (loginData.role === "admin") {
        endpoint = "http://localhost:5000/api/admin/login"
      }

      console.log("[v0] Attempting login to:", endpoint, "as role:", loginData.role)

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: loginData.email,
          password: loginData.password,
        }),
      })

      console.log("[v0] Response status:", response.status)
      console.log("[v0] Response ok:", response.ok)

      const data = await response.json()
      console.log("[v0] Response data:", data)

      if (!response.ok) {
        throw new Error(data.message || "Login failed")
      }

      if (loginData.role === "trainer") {
        localStorage.setItem("trainerToken", data.token)
      } else if (loginData.role === "admin") {
        localStorage.setItem("adminToken", data.token)
      } else {
        localStorage.setItem("authToken", data.token)
      }

      let userData
      if (loginData.role === "trainer") {
        userData = data.trainer
      } else if (loginData.role === "admin") {
        userData = data.admin
      } else {
        userData = data.user
      }

      const userToStore = {
        ...userData,
        name: userData.username || userData.name,
        role: loginData.role,
        profileComplete: false,
      }
      localStorage.setItem("fitnessUser", JSON.stringify(userToStore))

      console.log("[v0] Login successful, data stored:", userToStore)

      onLogin(userToStore)

      setLoginData({ email: "", password: "", role: "user" })
      onClose()
    } catch (error) {
      console.error("[v0] Login error details:", error)

      if (error.name === "TypeError" && error.message.includes("fetch")) {
        alert("Cannot connect to server. Make sure your backend is running on port 5000 and CORS is enabled.")
      } else if (error.message.includes("NetworkError") || error.message.includes("CORS")) {
        alert("CORS error: Backend needs to allow requests from localhost:3000")
      } else {
        alert(error.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()

    if (registerData.role === "admin") {
      alert("Admin accounts cannot be created through signup. Please contact system administrator.")
      return
    }

    if (registerData.password !== registerData.confirmPassword) {
      alert("Passwords do not match")
      return
    }

    setIsLoading(true)

    try {
      let endpoint = "http://localhost:5000/api/register"
      if (registerData.role === "trainer") {
        endpoint = "http://localhost:5000/api/trainer/register"
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: registerData.name,
          name: registerData.name,
          email: registerData.email,
          password: registerData.password,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Registration failed")
      }

      if (registerData.role === "trainer") {
        localStorage.setItem("trainerToken", data.token)
      } else {
        localStorage.setItem("authToken", data.token)
      }

      let userData
      if (registerData.role === "trainer") {
        userData = data.trainer
      } else {
        userData = data.user
      }

      const userToStore = {
        ...userData,
        name: userData.username || userData.name,
        role: registerData.role,
        profileComplete: false,
      }
      localStorage.setItem("fitnessUser", JSON.stringify(userToStore))

      console.log("[v0] Registration successful, data stored:", userToStore)

      onLogin(userToStore)

      setRegisterData({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "user",
      })
      onClose()
    } catch (error) {
      console.error("[v0] Registration error:", error)
      if (error.message.includes("fetch")) {
        alert("Cannot connect to server. Make sure your backend is running on port 5000.")
      } else {
        alert(error.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleForgotPassword = async (e) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      if (forgotPasswordStep === 1) {
        // Send OTP
        const response = await fetch("http://localhost:5000/api/forgot-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: forgotPasswordEmail,
            role: loginData.role,
          }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || "Failed to send OTP")
        }

        alert(`OTP sent to your email! (For testing: ${data.otp})`)
        setForgotPasswordStep(2)
      } else if (forgotPasswordStep === 2) {
        // Verify OTP
        const response = await fetch("http://localhost:5000/api/verify-otp", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: forgotPasswordEmail,
            otp: otp,
          }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || "Invalid OTP")
        }

        alert("OTP verified! Please enter your new password.")
        setForgotPasswordStep(3)
      } else if (forgotPasswordStep === 3) {
        // Reset password
        const response = await fetch("http://localhost:5000/api/reset-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: forgotPasswordEmail,
            otp: otp,
            newPassword: newPassword,
          }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || "Failed to reset password")
        }

        alert("Password reset successfully! Please login with your new password.")
        setShowForgotPassword(false)
        setForgotPasswordStep(1)
        setForgotPasswordEmail("")
        setOtp("")
        setNewPassword("")
      }
    } catch (error) {
      console.error("Forgot password error:", error)
      alert(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        <div className="modal-header">
          <h2 className="modal-title">
            {showForgotPassword ? "Reset Password" : mode === "login" ? "Welcome Back" : "Create Account"}
          </h2>
          <button onClick={onClose} className="modal-close">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="modal-body">
          {!showForgotPassword && (
            <div className="auth-tabs">
              <button
                className={`auth-tab ${mode === "login" ? "auth-tab-active" : ""}`}
                onClick={() => onSwitchMode("login")}
              >
                Login
              </button>
              <button
                className={`auth-tab ${mode === "signup" ? "auth-tab-active" : ""}`}
                onClick={() => onSwitchMode("signup")}
              >
                Sign Up
              </button>
            </div>
          )}

          {showForgotPassword ? (
            <form onSubmit={handleForgotPassword} className="auth-form">
              {forgotPasswordStep === 1 && (
                <>
                  <div className="form-group">
                    <label className="form-label">Account Type</label>
                    <select
                      value={loginData.role}
                      onChange={(e) => setLoginData({ ...loginData, role: e.target.value })}
                      className="form-input"
                      required
                    >
                      <option value="user">User</option>
                      <option value="trainer">Trainer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      placeholder="Enter your email"
                      value={forgotPasswordEmail}
                      onChange={(e) => setForgotPasswordEmail(e.target.value)}
                      className="form-input"
                      required
                    />
                  </div>
                </>
              )}

              {forgotPasswordStep === 2 && (
                <div className="form-group">
                  <label className="form-label">Enter OTP</label>
                  <input
                    type="text"
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="form-input"
                    maxLength={6}
                    required
                  />
                </div>
              )}

              {forgotPasswordStep === 3 && (
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="form-input"
                    required
                  />
                </div>
              )}

              <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                {isLoading
                  ? "Processing..."
                  : forgotPasswordStep === 1
                    ? "Send OTP"
                    : forgotPasswordStep === 2
                      ? "Verify OTP"
                      : "Reset Password"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForgotPassword(false)
                  setForgotPasswordStep(1)
                  setForgotPasswordEmail("")
                  setOtp("")
                  setNewPassword("")
                }}
                className="auth-switch-btn"
                style={{ marginTop: "1rem", textAlign: "center", width: "100%" }}
              >
                Back to Login
              </button>
            </form>
          ) : mode === "login" ? (
            <form onSubmit={handleLogin} className="auth-form">
              <div className="form-group">
                <label className="form-label">Login As</label>
                <select
                  value={loginData.role}
                  onChange={(e) => setLoginData({ ...loginData, role: e.target.value })}
                  className="form-input"
                  required
                >
                  <option value="user">User</option>
                  <option value="trainer">Trainer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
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
              <div style={{ textAlign: "right", marginBottom: "1rem" }}>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="auth-switch-btn"
                  style={{ fontSize: "0.875rem" }}
                >
                  Forgot Password?
                </button>
              </div>
              <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="auth-form">
              <div className="form-group">
                <label className="form-label">Sign Up As</label>
                <select
                  value={registerData.role}
                  onChange={(e) => setRegisterData({ ...registerData, role: e.target.value })}
                  className="form-input"
                  required
                >
                  <option value="user">User</option>
                  <option value="trainer">Trainer</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={registerData.name}
                  onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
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
              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input
                  type="password"
                  placeholder="Confirm your password"
                  value={registerData.confirmPassword}
                  onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                {isLoading ? "Creating account..." : "Create Account"}
              </button>
            </form>
          )}

          {!showForgotPassword && (
            <div className="auth-footer">
              <p className="auth-switch-text">
                {mode === "login" ? "Don't have an account?" : "Already have an account?"}
                <button onClick={() => onSwitchMode(mode === "login" ? "signup" : "login")} className="auth-switch-btn">
                  {mode === "login" ? "Sign up" : "Sign in"}
                </button>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
