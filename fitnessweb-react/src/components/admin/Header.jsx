"use client"
import "./Admin.css"
import "./Header.css"
import { Users, CreditCard, Dumbbell, Target, Shield, BarChart3, LogOut, LayoutDashboard } from "lucide-react"

export default function Header({ onLinkClick, onLogout, activeView, adminUser, onBackToHome, children }) {
  const links = [
    { name: "Admin Dashboard", icon: LayoutDashboard, key: "dashboard" },
    { name: "User Management", icon: Users, key: "users" },
    { name: "Profile Management", icon: Shield, key: "profile" },
    { name: "Fitness Goals", icon: Target, key: "goals" },
    { name: "Workout Plans", icon: Dumbbell, key: "workout" },
    { name: "Payment Management", icon: CreditCard, key: "payment" },
    { name: "Admin Management", icon: Shield, key: "admin" },
    { name: "Report", icon: BarChart3, key: "report" },
  ]

  return (
    <div className="layout-container">
      {/* Sidebar */}
      <div className="sidebar-container">
        <div className="sidebar-header">
          <div className="sidebar-header-content">
            <div className="sidebar-icon-box">
              <LayoutDashboard className="sidebar-main-icon" />
            </div>
            <div>
              <h1 className="sidebar-title">Admin Panel</h1>
              {adminUser && <p className="sidebar-subtitle">{adminUser.username}</p>}
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <ul className="sidebar-links">
            {links.map((link) => {
              const Icon = link.icon
              return (
                <li key={link.key}>
                  <button
                    onClick={() => onLinkClick(link.key)}
                    className={`sidebar-link ${activeView === link.key ? "active" : ""}`}
                  >
                    <Icon className="sidebar-link-icon" />
                    <span className="sidebar-link-text">{link.name}</span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="sidebar-logout">
            <button onClick={onLogout} className="sidebar-logout-btn">
              <LogOut className="sidebar-link-icon" />
              <span>Logout</span>
            </button>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-box">
            <p>
              Fitness & Nutrition <span>Admin</span>
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="main-content">
        <header className="dashboard-header">
          <h2>Dashboard Overview</h2>
          <div className="dashboard-header-right">
            <span>Welcome, {adminUser?.name || "Admin"}</span>
            <button onClick={onBackToHome} className="btn-back-home">
              Home
            </button>
          </div>
        </header>

        <div className="dashboard-main">{children}</div>
      </div>
    </div>
  )
}
