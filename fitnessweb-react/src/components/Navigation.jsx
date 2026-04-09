"use client"

import { useState, useEffect } from "react"

export default function Navigation({
  user,
  onLogout,
  onShowProfile,
  onShowAuth,
  setShowAuthModal,
  setAuthMode,
  onShowCommunity,
  onShowWorkoutCalendar,
  onShowUserDashboard,
  onShowTrainerDashboard,
  onShowAdminDashboard,
  onShowHome,
}) {
  const [showDropdown, setShowDropdown] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [userRole, setUserRole] = useState(null)

  useEffect(() => {
    console.log("[v0] Navigation - user prop:", user)

    if (user && user.role) {
      console.log("[v0] Navigation - Setting userRole from user.role:", user.role)
      setUserRole(user.role)
    } else {
      // Try to get role from localStorage if user prop doesn't have it
      const savedUser = localStorage.getItem("fitnessUser")
      if (savedUser) {
        try {
          const userData = JSON.parse(savedUser)
          console.log("[v0] Navigation - Setting userRole from localStorage:", userData.role)
          setUserRole(userData.role)
        } catch (error) {
          console.error("[v0] Failed to parse saved user:", error)
        }
      }
    }
  }, [user])

  useEffect(() => {
    console.log("[v0] Navigation - userRole changed to:", userRole)
    console.log("[v0] Navigation - Dashboard handlers available:", {
      trainer: !!onShowTrainerDashboard,
      admin: !!onShowAdminDashboard,
    })
  }, [userRole, onShowTrainerDashboard, onShowAdminDashboard])

  const handleLogin = (userData) => {
    onShowAuth(userData)
    setShowAuthModal(false)
  }

  const openLoginModal = () => {
    setAuthMode("login")
    setShowAuthModal(true)
  }

  const openSignupModal = () => {
    setAuthMode("signup")
    setShowAuthModal(true)
  }

  const handleLogout = () => {
    localStorage.removeItem("authToken")
    localStorage.removeItem("trainerToken")
    localStorage.removeItem("adminToken")
    localStorage.removeItem("fitnessUser")
    setUserRole(null)
    onLogout()
    setShowDropdown(false)
  }

  const handleShowProfile = () => {
    onShowProfile()
    setShowDropdown(false)
  }

  const getUserInitials = (name) => {
    return name
      .split(" ")
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const handleHomeClick = () => {
    if (onShowHome) {
      onShowHome()
    } else {
      // Fallback to scrolling if handler not provided
      const element = document.getElementById("home")
      if (element) {
        const offsetTop = element.offsetTop - 80
        window.scrollTo({
          top: offsetTop,
          behavior: "smooth",
        })
      }
    }
  }

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId)
    if (element) {
      const offsetTop = element.offsetTop - 80
      window.scrollTo({
        top: offsetTop,
        behavior: "smooth",
      })
    }
  }

  const handleMobileMenuClick = (action) => {
    setShowMobileMenu(false)
    if (action) action()
  }

  return (
    <nav className="nav-container">
      <div className="container">
        <div className="nav-inner">
          <div className="logo">
            <span>⚡ FitTracker</span>
          </div>

          {/* Desktop Navigation */}
          <div className="desktop-menu">
            <button onClick={handleHomeClick} className="nav-link">
              Home
            </button>
            <button onClick={() => scrollToSection("features")} className="nav-link">
              Features
            </button>
            <button onClick={() => scrollToSection("about")} className="nav-link">
              About
            </button>
            {user && (
              <button onClick={onShowCommunity} className="nav-link">
                Community
              </button>
            )}

            {user && userRole === "trainer" && onShowTrainerDashboard && (
              <button onClick={onShowTrainerDashboard} className="dashboard-nav-btn trainer-btn">
                💼 Trainer Dashboard
              </button>
            )}

            {user && userRole === "admin" && onShowAdminDashboard && (
              <button onClick={onShowAdminDashboard} className="dashboard-nav-btn admin-btn">
                ⚙️ Admin Dashboard
              </button>
            )}

            {user ? (
              <div className="dropdown-container">
                <button onClick={() => setShowDropdown(!showDropdown)} className="user-btn">
                  <div className="user-initials">{getUserInitials(user.name || user.username)}</div>
                  <span>▼</span>
                </button>

                {showDropdown && (
                  <div className="dropdown-menu">
                    <div className="dropdown-header">
                      <p className="user-name">{user.name || user.username}</p>
                      <p className="user-email">{user.email}</p>
                    </div>

                    <div className="dropdown-items">
                      <button onClick={handleShowProfile}>👤 My Profile</button>
                      <button
                        onClick={() => {
                          onShowWorkoutCalendar()
                          setShowDropdown(false)
                        }}
                      >
                        🏋️ My Plan
                      </button>
                      <button
                        onClick={() => {
                          onShowUserDashboard()
                          setShowDropdown(false)
                        }}
                      >
                        📊 My Dashboard
                      </button>
                      <button onClick={handleLogout}>🚪 Log Out</button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="auth-buttons">
                <button onClick={openLoginModal} className="login-btn">
                  Login
                </button>
                <button onClick={openSignupModal} className="signup-btn">
                  Sign Up
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="mobile-btn">
            <button onClick={() => setShowMobileMenu(!showMobileMenu)}>
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {showMobileMenu && (
          <div className="mobile-menu">
            <button onClick={() => handleMobileMenuClick(handleHomeClick)}>Home</button>
            <button onClick={() => handleMobileMenuClick(() => scrollToSection("features"))}>Features</button>
            <button onClick={() => handleMobileMenuClick(() => scrollToSection("about"))}>About</button>
            {user && <button onClick={() => handleMobileMenuClick(onShowCommunity)}>Community</button>}

            {user && userRole === "trainer" && onShowTrainerDashboard && (
              <button
                onClick={() => handleMobileMenuClick(onShowTrainerDashboard)}
                className="mobile-dashboard-btn trainer-btn"
              >
                💼 Trainer Dashboard
              </button>
            )}

            {user && userRole === "admin" && onShowAdminDashboard && (
              <button
                onClick={() => handleMobileMenuClick(onShowAdminDashboard)}
                className="mobile-dashboard-btn admin-btn"
              >
                ⚙️ Admin Dashboard
              </button>
            )}

            {user ? (
              <>
                <button onClick={() => handleMobileMenuClick(handleShowProfile)}>👤 My Profile</button>
                <button onClick={() => handleMobileMenuClick(onShowWorkoutCalendar)}>🏋️ My Plan</button>
                <button onClick={() => handleMobileMenuClick(onShowUserDashboard)}>📊 My Dashboard</button>
                <button onClick={() => handleMobileMenuClick(handleLogout)}>🚪 Log Out</button>
              </>
            ) : (
              <>
                <button onClick={() => handleMobileMenuClick(openLoginModal)}>Login</button>
                <button onClick={() => handleMobileMenuClick(openSignupModal)}>Sign Up</button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Overlay click */}
      {(showDropdown || showMobileMenu) && (
        <div
          className="overlay"
          onClick={() => {
            setShowDropdown(false)
            setShowMobileMenu(false)
          }}
        />
      )}

      {/* Styles */}
      <style jsx>{`
        .nav-container {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 50;
          background-color: #6b46c1;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        .container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 1.5rem;
        }
        .nav-inner {
          display: flex;
          justify-content: space-between;
          align-items: center;
          height: 4rem;
        }
        .logo span {
          font-size: 1.25rem;
          font-weight: bold;
          color: white;
        }
        .desktop-menu {
          display: flex;
          align-items: center;
          gap: 2rem;
        }
        .nav-link {
          color: white;
          font-weight: 500;
          transition: color 0.2s;
          background: none;
          border: none;
          cursor: pointer;
        }
        .nav-link:hover {
          color: #d6bcfa;
        }
        /* Added styles for dashboard buttons in main navigation */
        .dashboard-nav-btn {
          padding: 0.5rem 1rem;
          border-radius: 0.5rem;
          font-weight: 600;
          font-size: 0.875rem;
          border: 2px solid white;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .dashboard-nav-btn.trainer-btn {
          background-color: #9f7aea;
          color: white;
        }
        .dashboard-nav-btn.trainer-btn:hover {
          background-color: #805ad5;
          transform: translateY(-2px);
        }
        .dashboard-nav-btn.admin-btn {
          background-color: #ed8936;
          color: white;
        }
        .dashboard-nav-btn.admin-btn:hover {
          background-color: #dd6b20;
          transform: translateY(-2px);
        }
        .user-btn {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.25rem 0.5rem;
          border-radius: 9999px;
          background-color: #6b46c1;
          color: white;
          border: none;
          cursor: pointer;
        }
        .user-btn:hover {
          background-color: #553c9a;
        }
        .user-initials {
          width: 2rem;
          height: 2rem;
          border-radius: 9999px;
          background-color: white;
          color: #6b46c1;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 0.875rem;
        }
        .dropdown-container {
          position: relative;
        }
        .dropdown-menu {
          position: absolute;
          right: 0;
          margin-top: 0.5rem;
          width: 16rem;
          background: white;
          border-radius: 0.5rem;
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
          overflow: hidden;
          z-index: 50;
        }
        .dropdown-header {
          background-color: #6b46c1;
          padding: 0.75rem 1rem;
          color: white;
        }
        .user-name {
          font-weight: 500;
        }
        .user-email {
          font-size: 0.875rem;
          color: #d6bcfa;
        }
        .dropdown-items button {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          width: 100%;
          padding: 0.5rem 1rem;
          font-size: 0.875rem;
          background: none;
          border: none;
          cursor: pointer;
          text-align: left;
          color: #4a5568;
          transition: background 0.2s;
        }
        .dropdown-items button:hover {
          background-color: #f7fafc;
        }
        .auth-buttons {
          display: flex;
          gap: 1.5rem;
        }
        .login-btn,
        .signup-btn {
          padding: 0.5rem 1rem;
          border-radius: 0.5rem;
          font-weight: 600;
          cursor: pointer;
        }
        .login-btn {
          background: transparent;
          color: white;
          border: 1px solid white;
        }
        .login-btn:hover {
          background: rgba(255, 255, 255, 0.1);
        }
        .signup-btn {
          background: white;
          color: #6b46c1;
        }
        .signup-btn:hover {
          background: #f7f7f7;
        }

        .mobile-btn {
          display: none;
        }
        @media (max-width: 768px) {
          .desktop-menu {
            display: none;
          }
          .mobile-btn {
            display: block;
            color: white;
          }
          .mobile-menu {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
            background-color: #805ad5;
            padding: 0.5rem 1rem;
          }
          .mobile-menu button {
            padding: 0.5rem 1rem;
            color: white;
            text-align: left;
            border-radius: 0.25rem;
            background: none;
            border: none;
            cursor: pointer;
          }
          .mobile-menu button:hover {
            background-color: #6b46c1;
          }
          /* Added mobile dashboard button styles */
          .mobile-menu .mobile-dashboard-btn {
            font-weight: 600;
            border: 2px solid white;
          }
          .mobile-menu .mobile-dashboard-btn.trainer-btn {
            background-color: #9f7aea;
          }
          .mobile-menu .mobile-dashboard-btn.admin-btn {
            background-color: #ed8936;
          }
        }

        .overlay {
          position: fixed;
          inset: 0;
          z-index: 40;
        }
      `}</style>
    </nav>
  )
}
