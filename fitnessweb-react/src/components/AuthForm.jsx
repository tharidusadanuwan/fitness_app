"use client"

import { useState } from "react"
import { ArrowLeft } from "lucide-react"

export default function AuthForm({ onLogin, onCancel }) {
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("login")
  const [loginData, setLoginData] = useState({ email: "", password: "", role: "user" })
  const [registerData, setRegisterData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "user",
  })

  const handleLogin = async (e) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      let apiEndpoint = "http://localhost:5000/api/auth/login"
      let tokenKey = "token"

      if (loginData.role === "trainer") {
        apiEndpoint = "http://localhost:5000/api/trainer/login"
        tokenKey = "trainerToken"
      } else if (loginData.role === "admin") {
        apiEndpoint = "http://localhost:5000/api/admin/login"
        tokenKey = "adminToken"
      }

      const response = await fetch(apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: loginData.email,
          password: loginData.password,
        }),
      })

      const data = await response.json()

      if (data.success || data.token) {
        localStorage.setItem(tokenKey, data.token)

        const userData = {
          id: data.user?.id || data.admin?.id || data.trainer?.id,
          name: data.user?.name || data.admin?.username || data.trainer?.name,
          email: data.user?.email || data.admin?.email || data.trainer?.email,
          role: loginData.role,
          profileComplete: data.user?.profileComplete || false,
        }

        if (loginData.role === "admin") {
          localStorage.setItem("adminUser", JSON.stringify(userData))
        } else if (loginData.role === "trainer") {
          localStorage.setItem("trainerUser", JSON.stringify(userData))
        } else {
          localStorage.setItem("fitnessUser", JSON.stringify(userData))
        }

        onLogin(userData)
      } else {
        alert("Login failed: " + (data.message || "Invalid credentials"))
      }
    } catch (error) {
      console.error("Login error:", error)
      alert("Login error: " + error.message)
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
      let apiEndpoint = "http://localhost:5000/api/auth/register"
      let tokenKey = "token"

      if (registerData.role === "trainer") {
        apiEndpoint = "http://localhost:5000/api/trainer/register"
        tokenKey = "trainerToken"
      }

      const response = await fetch(apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: registerData.name,
          email: registerData.email,
          password: registerData.password,
        }),
      })

      const data = await response.json()

      if (data.success || data.token) {
        localStorage.setItem(tokenKey, data.token)

        const userData = {
          id: data.user?.id || data.trainer?.id,
          name: data.user?.name || data.trainer?.name,
          email: data.user?.email || data.trainer?.email,
          role: registerData.role,
          profileComplete: data.user?.profileComplete || false,
        }

        if (registerData.role === "trainer") {
          localStorage.setItem("trainerUser", JSON.stringify(userData))
        } else {
          localStorage.setItem("fitnessUser", JSON.stringify(userData))
        }

        onLogin(userData)
      } else {
        alert("Registration failed: " + (data.message || "Unknown error"))
      }
    } catch (error) {
      console.error("Register error:", error)
      alert("Registration error: " + error.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      <div className="w-full max-w-md">
        <button onClick={onCancel} className="mb-4 text-gray-600 hover:text-gray-800 flex items-center">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </button>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold">Welcome to FitTrack Pro</h2>
            <p className="text-gray-600 mt-2">Sign in to your account or create a new one</p>
          </div>

          <div className="flex mb-6">
            <button
              className={`flex-1 py-2 px-4 text-center rounded-l-lg ${
                activeTab === "login" ? "bg-indigo-600 text-white" : "bg-gray-200 text-gray-700"
              }`}
              onClick={() => setActiveTab("login")}
            >
              Login
            </button>
            <button
              className={`flex-1 py-2 px-4 text-center rounded-r-lg ${
                activeTab === "register" ? "bg-indigo-600 text-white" : "bg-gray-200 text-gray-700"
              }`}
              onClick={() => setActiveTab("register")}
            >
              Register
            </button>
          </div>

          {activeTab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Login As</label>
                <select
                  value={loginData.role}
                  onChange={(e) => setLoginData({ ...loginData, role: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="user">User</option>
                  <option value="trainer">Trainer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 disabled:opacity-50"
              >
                {isLoading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Register As</label>
                <select
                  value={registerData.role}
                  onChange={(e) => setRegisterData({ ...registerData, role: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="user">User</option>
                  <option value="trainer">Trainer</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={registerData.name}
                  onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={registerData.email}
                  onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  placeholder="Create a password"
                  value={registerData.password}
                  onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                <input
                  type="password"
                  placeholder="Confirm your password"
                  value={registerData.confirmPassword}
                  onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 disabled:opacity-50"
              >
                {isLoading ? "Creating account..." : "Create Account"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
