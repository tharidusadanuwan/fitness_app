"use client"

import { Users, Dumbbell, BarChart2, LogOut, Home } from "lucide-react"
import "./TrainerHeader.css"

export default function TrainerHeader({ onLinkClick, onLogout, activeView, trainerUser, onBackToHome, children }) {
  const links = [
    { name: "View Clients", icon: Users, key: "clients" },
    { name: "Create Workout Plan", icon: Dumbbell, key: "workoutPlan" },
    { name: "Track Progress", icon: BarChart2, key: "progress" },
  ]

  return (
    <div className="trainer-layout-container">
      {/* Sidebar */}
      <aside className="trainer-sidebar-container">
        <div className="trainer-sidebar-header">
          <div className="trainer-sidebar-header-content">
            <div className="trainer-sidebar-icon-box">
              <Dumbbell className="trainer-sidebar-main-icon" />
            </div>
            <div>
              <h1 className="trainer-sidebar-title">Trainer Panel</h1>
              <p className="trainer-sidebar-subtitle">Fitness Management</p>
            </div>
          </div>
        </div>

        <nav className="trainer-sidebar-nav">
          <div className="trainer-sidebar-links">
            {links.map((link) => {
              const Icon = link.icon
              const isActive = activeView === link.key
              return (
                <button
                  key={link.key}
                  onClick={() => onLinkClick(link.key)}
                  className={`trainer-sidebar-link ${isActive ? "active" : ""}`}
                >
                  <Icon className={`trainer-sidebar-link-icon ${isActive ? "pulse" : ""}`} />
                  <span className="trainer-sidebar-link-text">{link.name}</span>
                </button>
              )
            })}
          </div>

          <div className="sidebar-logout">
            <button onClick={onLogout} className="sidebar-logout-btn">
                <LogOut className="w-5 h-5 mr-3" />
                <span>Logout</span>
            </button>
            </div>

        </nav>

        <div className="trainer-sidebar-footer">
          <div className="trainer-sidebar-footer-box">
            <p>
              © 2025 FitTrack Pro <br />
              <span>Trainer Dashboard</span>
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="trainer-main-content">
        {/* Top Dashboard Header */}
        <header className="trainer-dashboard-header">
          <h2>Dashboard Overview</h2>
          <div className="trainer-dashboard-header-right">
            <span>Welcome, {trainerUser?.name || "Trainer"}</span>
            <button onClick={onBackToHome} className="btn-back-home">Home</button>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="trainer-dashboard-main">
          {children} {/* This is where TrainerDashboard content will render */}
        </div>
      </div>
    </div>
  )
}
