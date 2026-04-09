"use client"

import { useState, useEffect } from "react"
import AdminLogin from "./AdminLogin"
import AdminDashboard from "./AdminDashboard"

export default function AdminPortal({ onBackToHome }) {
  const [adminUser, setAdminUser] = useState(null)

  useEffect(() => {
    // Check if admin is already logged in
    const token = localStorage.getItem("adminToken")
    const savedAdmin = localStorage.getItem("adminUser")

    if (token && savedAdmin) {
      try {
        const adminData = JSON.parse(savedAdmin)
        setAdminUser(adminData)
      } catch (error) {
        console.error("Failed to parse saved admin data:", error)
        localStorage.removeItem("adminToken")
        localStorage.removeItem("adminUser")
      }
    }
  }, [])

  const handleAdminLogin = (adminData) => {
    setAdminUser(adminData)
    localStorage.setItem("adminUser", JSON.stringify(adminData))
  }

  const handleAdminLogout = () => {
    setAdminUser(null)
    localStorage.removeItem("adminToken")
    localStorage.removeItem("adminUser")
  }

  if (!adminUser) {
    return <AdminLogin onAdminLogin={handleAdminLogin} onBackToHome={onBackToHome} />
  }

  return <AdminDashboard adminUser={adminUser} onAdminLogout={handleAdminLogout} onBackToHome={onBackToHome} />
}
