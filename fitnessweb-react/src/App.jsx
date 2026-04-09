"use client"

import { useState, useEffect } from "react"
import HomePage from "./components/HomePage"
import ProfilePage from "./components/ProfilePage"
import WorkoutPlan from "./components/WorkoutPlan"
import SubscriptionSelection from "./components/SubscriptionSelection"
import AdminPortal from "./components/admin/AdminPortal"
import WorkoutCalendar from "./components/WorkoutCalendar"
import Navigation from "./components/Navigation"
import Community from "./components/Community"
import TrainerPortal from "./components/trainer/TrainerPortal"
import UserDashboard from "./components/UserDashboard"
import "./App.css"

function App() {
  const [user, setUser] = useState(null)
  const [currentView, setCurrentView] = useState("home") // "home", "profile", "subscription", "workout", "calendar", "trainer", or "admin"
  const [subscriptionStatus, setSubscriptionStatus] = useState(null)
  const [isCheckingSubscription, setIsCheckingSubscription] = useState(false)
  const [workoutPlanData, setWorkoutPlanData] = useState({ fitnessGoal: null, userBMI: null })
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [authMode, setAuthMode] = useState("login")

  useEffect(() => {
    if (window.location.pathname === "/admin") {
      setCurrentView("admin")
    } else if (window.location.pathname === "/trainer") {
      setCurrentView("trainer")
    }
  }, [])

  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname === "/admin") {
        setCurrentView("admin")
      } else if (window.location.pathname === "/trainer") {
        setCurrentView("trainer")
      }
    }

    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  useEffect(() => {
    if (window.location.pathname === "/admin") {
      setCurrentView("admin")
    } else if (window.location.pathname === "/trainer") {
      setCurrentView("trainer")
    }
  }, [])

  const verifySubscription = async (userId) => {
    setIsCheckingSubscription(true)
    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch(`http://localhost:5000/api/subscription/status`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })

      if (response.ok) {
        const data = await response.json()
        setSubscriptionStatus(data)
        return data.hasActiveSubscription
      } else {
        setSubscriptionStatus({ hasActiveSubscription: false })
        return false
      }
    } catch (error) {
      setSubscriptionStatus({ hasActiveSubscription: false })
      return false
    } finally {
      setIsCheckingSubscription(false)
    }
  }

  const verifyAuthentication = async () => {
    const token = localStorage.getItem("authToken")
    const savedUser = localStorage.getItem("fitnessUser")

    if (token && savedUser) {
      try {
        const userData = JSON.parse(savedUser)
        setUser(userData)

        if (userData.id) {
          await verifySubscription(userData.id)
        }
      } catch (error) {
        localStorage.removeItem("fitnessUser")
        localStorage.removeItem("authToken")
      }
    }
  }

  useEffect(() => {
    verifyAuthentication()
  }, [])

  const handleLogin = async (userData) => {
    setUser(userData)

    if (userData.role === "user" && userData.id) {
      const hasActiveSubscription = await verifySubscription(userData.id)
      if (!hasActiveSubscription) {
        setCurrentView("subscription")
      }
    }
  }

  const handleLogout = () => {
    setUser(null)
    setSubscriptionStatus(null)
    setCurrentView("home")
    localStorage.removeItem("fitnessUser")
    localStorage.removeItem("authToken")
  }

  const handleShowProfile = async () => {
    if (user && user.id) {
      const hasActiveSubscription = await verifySubscription(user.id)
      if (hasActiveSubscription) {
        setCurrentView("profile")
      } else {
        setCurrentView("subscription")
      }
    }
  }

  const handleBackToHome = () => {
    setCurrentView("home")
    window.history.pushState({}, "", "/")
  }

  const handleShowWorkoutPlan = (fitnessGoal, userBMI) => {
    setWorkoutPlanData({ fitnessGoal, userBMI })
    setCurrentView("workout")
  }

  const handleShowCalendar = () => {
    setCurrentView("calendar")
  }

  const handleShowUserDashboard = () => {
    setCurrentView("dashboard")
  }

  const handleShowCommunity = () => {
    setCurrentView("community")
  }

  const handleBackToProfile = () => {
    setCurrentView("profile")
  }

  const handleSubscriptionSuccess = () => {
    setCurrentView("profile")
    if (user && user.id) {
      verifySubscription(user.id)
    }
  }

  const handleUpdateUser = (updatedUser) => {
    setUser(updatedUser)
    localStorage.setItem("fitnessUser", JSON.stringify(updatedUser))
  }

  const handleShowTrainerDashboard = () => {
    setCurrentView("trainer")
  }

  const handleShowAdminDashboard = () => {
    setCurrentView("admin")
  }

  const handleShowHome = () => {
    setCurrentView("home")
    window.history.pushState({}, "", "/")
  }

  if (isCheckingSubscription) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying subscription...</p>
        </div>
      </div>
    )
  }

  if (currentView === "trainer") {
    return <TrainerPortal onBackToHome={handleBackToHome} />
  }

  if (currentView === "admin") {
    return <AdminPortal onBackToHome={handleBackToHome} />
  }

  if (currentView === "dashboard" && user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Navigation
          user={user}
          onLogout={handleLogout}
          onShowProfile={handleShowProfile}
          onShowAuth={handleLogin}
          setShowAuthModal={setShowAuthModal}
          setAuthMode={setAuthMode}
          onShowWorkoutCalendar={handleShowCalendar}
          onShowUserDashboard={handleShowUserDashboard}
          onShowCommunity={handleShowCommunity}
          onShowTrainerDashboard={handleShowTrainerDashboard}
          onShowAdminDashboard={handleShowAdminDashboard}
          onShowHome={handleShowHome}
        />
        <div className="pt-20">
          <UserDashboard user={user} />
        </div>
      </div>
    )
  }

  if (currentView === "community" && user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Navigation
          user={user}
          onLogout={handleLogout}
          onShowProfile={handleShowProfile}
          onShowAuth={handleLogin}
          setShowAuthModal={setShowAuthModal}
          setAuthMode={setAuthMode}
          onShowWorkoutCalendar={handleShowCalendar}
          onShowUserDashboard={handleShowUserDashboard}
          onShowCommunity={handleShowCommunity}
          onShowTrainerDashboard={handleShowTrainerDashboard}
          onShowAdminDashboard={handleShowAdminDashboard}
          onShowHome={handleShowHome}
        />
        <div className="pt-20">
          <Community />
        </div>
      </div>
    )
  }

  if (currentView === "subscription" && user) {
    return (
      <SubscriptionSelection user={user} onSubscriptionSuccess={handleSubscriptionSuccess} onBack={handleBackToHome} />
    )
  }

  if (currentView === "calendar" && user) {
    return (
      <WorkoutCalendar
        user={user}
        onLogout={handleLogout}
        onShowProfile={handleShowProfile}
        onShowAuth={handleLogin}
        setShowAuthModal={setShowAuthModal}
        setAuthMode={setAuthMode}
        onBack={handleBackToProfile}
        onShowHome={handleShowHome}
      />
    )
  }

  if (currentView === "workout" && user) {
    return (
      <WorkoutPlan
        user={user}
        onLogout={handleLogout}
        onShowProfile={handleShowProfile}
        onShowAuth={handleLogin}
        setShowAuthModal={setShowAuthModal}
        setAuthMode={setAuthMode}
        onBack={handleBackToProfile}
        fitnessGoal={workoutPlanData.fitnessGoal}
        userBMI={workoutPlanData.userBMI}
        onShowCalendar={handleShowCalendar}
        onShowHome={handleShowHome}
      />
    )
  }

  if (currentView === "profile" && user) {
    return (
      <ProfilePage
        user={user}
        onUpdateUser={handleUpdateUser}
        onBack={handleBackToHome}
        onLogout={handleLogout}
        onShowProfile={handleShowProfile}
        onShowAuth={handleLogin}
        setShowAuthModal={setShowAuthModal}
        setAuthMode={setAuthMode}
        onShowWorkoutPlan={handleShowWorkoutPlan}
        subscriptionStatus={subscriptionStatus}
        onShowHome={handleShowHome}
      />
    )
  }

  return (
    <>
      <HomePage
        onShowAuth={handleLogin}
        onNavigate={() => {}}
        user={user}
        onLogout={handleLogout}
        onShowProfile={handleShowProfile}
        setShowAuthModal={setShowAuthModal}
        setAuthMode={setAuthMode}
        onShowWorkoutCalendar={handleShowCalendar}
        onShowUserDashboard={handleShowUserDashboard}
        onShowCommunity={handleShowCommunity}
        onShowTrainerDashboard={handleShowTrainerDashboard}
        onShowAdminDashboard={handleShowAdminDashboard}
        onShowHome={handleShowHome}
      />
    </>
  )
}

export default App
